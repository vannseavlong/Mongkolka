import { randomUUID } from "node:crypto";
import { DriveNotConnectedError } from "../../services/drive/drive-errors.js";
import { storageFor } from "../../services/storage/index.js";
import { RateLimiter } from "../../utils/rate-limit.js";
import { TtlCache } from "../../utils/ttl-cache.js";
import { matchesSignature } from "../../utils/image-signature.js";
import { PublicSiteService } from "../public-site/public-site.service.js";
import { GuestPhotosModel } from "./guest-photos.model.js";
import { GuestPhotosQueue } from "./guest-photos.queue.js";
import {
  ALLOWED_MIME,
  GUEST_PHOTOS_MAX_BYTES_PER_COUPLE,
  PHOTO_STATUSES,
  photoSettingsFromProfile,
  type PhotoStatus,
} from "./guest-photos.limits.js";

export interface PublicPhoto {
  photo_id: string;
  url: string;
  uploader_name: string | null;
}

export type UploadResult =
  | { ok: true; photo_id: string; status: PhotoStatus }
  | {
      ok: false;
      status: 400 | 403 | 502 | 404 | 413 | 415 | 429;
      error: "empty" | "not_found" | "uploads_disabled" | "too_large" | "unsupported_type" | "rate_limited" | "guest_limit" | "storage_failed";
    };

const uploadLimiter = new RateLimiter(60 * 60 * 1000);

// Public gallery, keyed by the couple's actor sheet id (so moderation can evict by it).
// Short TTL so new approved photos appear within seconds with no coupling to the
// upload path; moderation deletes the entry so a removal is instant.
const galleryCache = new TtlCache<PublicPhoto[]>(20_000, 1000);

function normalizeStatus(row: Record<string, unknown>): PhotoStatus {
  return (PHOTO_STATUSES as readonly unknown[]).includes(row.status) ? (row.status as PhotoStatus) : "pending";
}

type PhotoRow = Record<string, unknown> & { queued: boolean };

async function allRows(actorSheetId: string): Promise<PhotoRow[]> {
  const stored = await GuestPhotosModel.findMany(actorSheetId);
  const queued = GuestPhotosQueue.pending(actorSheetId);
  const queuedIds = new Set(queued.map((r) => r.photo_id));
  return [
    ...stored
      .filter((r) => !queuedIds.has(r.photo_id as string))
      .map((r): PhotoRow => ({ ...(r as Record<string, unknown>), queued: false })),
    ...queued.map((r): PhotoRow => ({ ...r, queued: true })),
  ];
}

export const GuestPhotosService = {
  // ---- public (guest) side ------------------------------------------------

  async upload(
    slug: string,
    input: { body: Buffer; mimeType: string; ip: string; uploaderName?: string; uploaderToken?: string },
  ): Promise<UploadResult> {
    const entry = await PublicSiteService.resolve(slug);
    if (!entry.site || !entry.actorSheetId || !entry.coupleId) {
      return { ok: false, status: 404, error: "not_found" };
    }
    const actorSheetId = entry.actorSheetId;
    const settings = photoSettingsFromProfile(entry.site.profile as Record<string, unknown> | null);

    if (settings.mode === "off") return { ok: false, status: 403, error: "uploads_disabled" };
    if (input.body.length === 0) return { ok: false, status: 400, error: "empty" };

    const ext = ALLOWED_MIME[input.mimeType];
    if (!ext || !matchesSignature(input.mimeType, input.body)) {
      return { ok: false, status: 415, error: "unsupported_type" };
    }
    if (input.body.length > settings.maxSizeMb * 1024 * 1024) {
      return { ok: false, status: 413, error: "too_large" };
    }
    if (!uploadLimiter.hit(`${slug}:${input.ip}`, settings.ratePerIpPerHour)) {
      return { ok: false, status: 429, error: "rate_limited" };
    }

    // Per-guest cap. Guests have no accounts and a wedding venue shares one IP, so the
    // client sends a random id it keeps in localStorage; fall back to the IP without one.
    const token = input.uploaderToken || `ip:${input.ip}`;
    const rows = await allRows(actorSheetId);
    const mine = rows.filter((r) => r.uploader_token === token).length;
    const usedBytes = rows.reduce((sum, r) => sum + (Number(r.size_bytes) || 0), 0);
    if (mine >= settings.maxPerGuest || usedBytes + input.body.length > GUEST_PHOTOS_MAX_BYTES_PER_COUPLE) return { ok: false, status: 429, error: "guest_limit" };

    const photoId = randomUUID();
    // Under the couple's prefix so storageFor() can route it (their own Drive).
    const key = `couples/${entry.coupleId}/guest-photos/${photoId}.${ext}`;
    let url: string;
    try {
      url = await storageFor(entry.coupleId).put(key, input.body, input.mimeType);
    } catch (err) {
      // The couple has no Drive connected: for a guest that is the same as photos being off.
      if (err instanceof DriveNotConnectedError) return { ok: false, status: 403, error: "uploads_disabled" };
      console.error(`[guest-photos] storage put failed for ${key}: ${err instanceof Error ? err.message : String(err)}`);
      return { ok: false, status: 502, error: "storage_failed" };
    }
    const status: PhotoStatus = settings.mode === "auto" ? "approved" : "pending";

    GuestPhotosQueue.enqueue(actorSheetId, {
      photo_id: photoId,
      storage_key: key,
      url,
      uploader_name: input.uploaderName?.trim().slice(0, 80) || undefined,
      uploader_token: token,
      mime_type: input.mimeType,
      size_bytes: input.body.length,
      status,
    });
    if (status === "approved") galleryCache.delete(actorSheetId);

    return { ok: true, photo_id: photoId, status };
  },

  /** Approved photos only; null if the site isn't published. */
  async listPublic(slug: string): Promise<PublicPhoto[] | null> {
    const entry = await PublicSiteService.resolve(slug);
    if (!entry.site || !entry.actorSheetId) return null;
    const actorSheetId = entry.actorSheetId;

    return galleryCache.getOrLoad(actorSheetId, async () => {
      const rows = await allRows(actorSheetId);
      return rows
        .filter((r) => normalizeStatus(r) === "approved")
        .map((r) => ({
          photo_id: r.photo_id as string,
          url: r.url as string,
          uploader_name: (r.uploader_name as string | null) ?? null,
        }));
    });
  },

  // ---- couple (moderation) side ------------------------------------------

  async list(actorSheetId: string) {
    const rows = await allRows(actorSheetId);
    return rows
      .map((r) => ({
        photo_id: r.photo_id as string,
        url: r.url as string,
        uploader_name: (r.uploader_name as string | null) ?? null,
        status: normalizeStatus(r),
        size_bytes: Number(r.size_bytes ?? 0),
        uploaded_at: (r._created_at as string | undefined) ?? null,
        queued: r.queued,
      }))
      .sort((a, b) => String(b.uploaded_at ?? "").localeCompare(String(a.uploaded_at ?? "")));
  },

  async setStatus(actorSheetId: string, photoId: string, status: PhotoStatus): Promise<boolean> {
    try {
      if (GuestPhotosQueue.patch(actorSheetId, photoId, { status })) return true;
      const row = await GuestPhotosModel.findById(actorSheetId, photoId);
      if (!row) return false;
      await GuestPhotosModel.update(actorSheetId, photoId, { status });
      return true;
    } finally {
      galleryCache.delete(actorSheetId);
    }
  },

  /**
   * Removes the metadata row (or cancels it if still queued) and the stored file.
   * Row first, file second: if the file delete fails the photo is already gone from
   * the site — we log the orphan instead of resurrecting it.
   */
  async remove(actorSheetId: string, coupleId: string, photoId: string): Promise<boolean> {
    try {
      const queued = GuestPhotosQueue.cancel(actorSheetId, photoId);
      let key: string | undefined = queued?.storage_key as string | undefined;
      let url: string | undefined = queued?.url as string | undefined;
      if (!queued) {
        const row = await GuestPhotosModel.findById(actorSheetId, photoId);
        if (!row) return false;
        key = row.storage_key as string;
        url = row.url as string;
        await GuestPhotosModel.delete(actorSheetId, photoId);
      }
      if (key) {
        await storageFor(coupleId)
          .delete(key, url)
          .catch((err) => console.error(`[guest-photos] orphaned file ${key}: could not delete`, err));
      }
      return true;
    } finally {
      galleryCache.delete(actorSheetId);
    }
  },

  async removeMany(actorSheetId: string, coupleId: string, photoIds: string[]) {
    let removed = 0;
    for (const id of photoIds) {
      if (await GuestPhotosService.remove(actorSheetId, coupleId, id)) removed += 1;
    }
    return removed;
  },
};
