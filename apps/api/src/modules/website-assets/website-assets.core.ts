import { randomUUID } from "node:crypto";
import { sameMediaUrl, toPublicUrl, toStoredUrl } from "../../utils/media-url.js";
import { KeyedLock } from "../../utils/keyed-lock.js";
import { matchesSignature, readImageSize } from "../../utils/image-signature.js";
import { DriveNotConnectedError } from "../../services/drive/drive-errors.js";
import { ALLOWED_MIME, ASSET_LIMITS, type AssetLimits } from "./website-assets.limits.js";

/** Minimal shapes the core needs; the real model/storage satisfy them, tests fake them. */
export interface AssetRecord {
  asset_id: string;
  url: string;
  storage_key: string;
  mime: string;
  size_bytes: number;
  width?: unknown;
  height?: unknown;
  _created_at?: unknown;
  [k: string]: unknown;
}
export interface SectionRecord {
  section_id: string;
  section_key: string;
  content?: unknown;
  [k: string]: unknown;
}
export interface AssetModel {
  findMany(sheet: string): Promise<AssetRecord[]>;
  findById(sheet: string, id: string): Promise<AssetRecord | null>;
  create(sheet: string, data: Record<string, unknown>): Promise<unknown>;
  delete(sheet: string, id: string): Promise<unknown>;
  findSections(sheet: string): Promise<SectionRecord[]>;
  findSectionById(sheet: string, sectionId: string): Promise<SectionRecord | null>;
  findProfile(sheet: string): Promise<{ profile_id: string; cover_photo_url?: unknown } | null>;
  updateProfileCover(sheet: string, profileId: string, coverPhotoUrl: string): Promise<unknown>;
  updateSectionContent(sheet: string, sectionId: string, content: unknown): Promise<unknown>;
}
export interface AssetStorage {
  put(key: string, body: Buffer, mime: string): Promise<string>;
  delete(key: string, url?: string): Promise<void>;
}
export interface Deps {
  model: AssetModel;
  storageFor: (coupleId: string) => AssetStorage;
  invalidateCouple: (coupleId: string) => void;
  /** Current limits (env defaults plus admin overrides). Omitted in tests, which use the env defaults. */
  getLimits?: () => Promise<AssetLimits>;
}
export interface Tenant {
  coupleId: string;
  actorSheetId: string;
}

export type UploadError = "empty" | "too_large" | "unsupported_type" | "image_too_large" | "quota_exceeded" | "drive_not_connected" | "storage_failed";
export type UploadResult =
  | { ok: true; asset: PublicAsset }
  | { ok: false; status: 400 | 409 | 413 | 415 | 424 | 502; error: UploadError };
export type DeleteResult =
  | { ok: true }
  | { ok: false; status: 404 | 409; error: "not_found" | "in_use"; sections?: UsageSection[]; cover?: boolean };

export interface UsageSection {
  section_id: string;
  section_key: string;
}
export interface PublicAsset {
  asset_id: string;
  url: string;
  mime: string;
  size_bytes: number;
  width: number | null;
  height: number | null;
  created_at: string | null;
}

function toPublic(r: AssetRecord): PublicAsset {
  // Stored as a path ("/uploads/..."); the API address is added on the way out.
  const num = (v: unknown) => (v === null || v === undefined || v === "" || !Number.isFinite(Number(v)) ? null : Number(v));
  return {
    asset_id: r.asset_id,
    url: toPublicUrl(r.url),
    mime: r.mime,
    size_bytes: Number(r.size_bytes ?? 0),
    width: num(r.width),
    height: num(r.height),
    created_at: typeof r._created_at === "string" ? r._created_at : null,
  };
}

/** Section content may arrive as an object or a JSON string depending on the sheet layer. */
function parseContent(value: unknown): unknown {
  if (typeof value !== "string") return value;
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

function containsUrl(node: unknown, url: string): boolean {
  if (typeof node === "string" && sameMediaUrl(node, url)) return true;
  if (Array.isArray(node)) return node.some((n) => containsUrl(n, url));
  if (node && typeof node === "object") return Object.values(node).some((n) => containsUrl(n, url));
  return false;
}

/** Array items equal to the URL are removed; object fields equal to it become "". */
function stripUrl(node: unknown, url: string): unknown {
  const isUrl = (v: unknown) => typeof v === "string" && sameMediaUrl(v, url);
  if (Array.isArray(node)) return node.filter((n) => !isUrl(n)).map((n) => stripUrl(n, url));
  if (node && typeof node === "object") {
    return Object.fromEntries(
      Object.entries(node).map(([k, v]) => [k, isUrl(v) ? "" : stripUrl(v, url)]),
    );
  }
  return node;
}

export function createWebsiteAssetsCore(deps: Deps) {
  const { model } = deps;
  const lock = new KeyedLock();

  async function usageOf(sheet: string, url: string): Promise<{ section: SectionRecord; content: unknown }[]> {
    const sections = await model.findSections(sheet);
    return sections
      .map((section) => ({ section, content: parseContent(section.content) }))
      .filter((s) => containsUrl(s.content, url));
  }

  async function coverUsed(sheet: string, url: string) {
    const profile = await model.findProfile(sheet);
    return profile && typeof profile.cover_photo_url === "string" && sameMediaUrl(profile.cover_photo_url, url) ? profile : null;
  }

  return {
    async list(t: Tenant): Promise<PublicAsset[]> {
      const rows = await model.findMany(t.actorSheetId);
      return rows
        .map(toPublic)
        .sort((a, b) => String(b.created_at ?? "").localeCompare(String(a.created_at ?? "")));
    },

    async upload(t: Tenant, input: { body: Buffer; mimeType: string }): Promise<UploadResult> {
      if (input.body.length === 0) return { ok: false, status: 400, error: "empty" };
      const limits = (await deps.getLimits?.()) ?? ASSET_LIMITS;
      const ext = ALLOWED_MIME[input.mimeType];
      if (!ext || !matchesSignature(input.mimeType, input.body)) {
        return { ok: false, status: 415, error: "unsupported_type" };
      }
      if (input.body.length > limits.maxBytes) return { ok: false, status: 413, error: "too_large" };

      // Count-check and insert are serialised per couple so parallel uploads can't overshoot the quota.
      const size = readImageSize(input.mimeType, input.body);
      if (size && (size.width > limits.maxDimension || size.height > limits.maxDimension)) {
        return { ok: false, status: 413, error: "image_too_large" };
      }

      return lock.run(t.coupleId, async (): Promise<UploadResult> => {
        const existing = await model.findMany(t.actorSheetId);
        if (existing.length >= limits.maxPerCouple) {
          return { ok: false, status: 409, error: "quota_exceeded" };
        }
        const assetId = randomUUID();
        // Key is built from ids and an allowlisted extension; the client filename is never used.
        const key = `couples/${t.coupleId}/assets/${assetId}.${ext}`;
        const storage = deps.storageFor(t.coupleId);
        let url: string;
        try {
          url = await storage.put(key, input.body, input.mimeType);
        } catch (err) {
          if (err instanceof DriveNotConnectedError) return { ok: false, status: 424, error: "drive_not_connected" };
          // Only the message: Google errors carry the whole request.
          console.error(`[website-assets] storage put failed for ${key}: ${err instanceof Error ? err.message : String(err)}`);
          return { ok: false, status: 502, error: "storage_failed" };
        }
        const row = {
          asset_id: assetId,
          couple_id: t.coupleId,
          storage_key: key,
          // The path only, so the sheet does not hold the API address (see utils/media-url.ts).
          url: toStoredUrl(url),
          mime: input.mimeType,
          size_bytes: input.body.length,
          width: size?.width,
          height: size?.height,
        };
        try {
          await model.create(t.actorSheetId, row);
        } catch (err) {
          console.error(`[website-assets] row create failed for ${key}`, err);
          await storage.delete(key, url).catch((e) => console.error(`[website-assets] orphaned file ${key}`, e));
          return { ok: false, status: 502, error: "storage_failed" };
        }
        return { ok: true, asset: toPublic({ ...row, _created_at: new Date().toISOString() }) };
      });
    },

    /** null when the asset doesn't exist in this couple's sheet. */
    async usage(t: Tenant, assetId: string): Promise<{ sections: UsageSection[]; cover: boolean } | null> {
      const asset = await model.findById(t.actorSheetId, assetId);
      if (!asset) return null;
      const sections = (await usageOf(t.actorSheetId, asset.url)).map(({ section }) => ({
        section_id: section.section_id,
        section_key: section.section_key,
      }));
      return { sections, cover: !!(await coverUsed(t.actorSheetId, asset.url)) };
    },

    async remove(t: Tenant, assetId: string, force: boolean): Promise<DeleteResult> {
      const asset = await model.findById(t.actorSheetId, assetId);
      if (!asset) return { ok: false, status: 404, error: "not_found" };

      const used = await usageOf(t.actorSheetId, asset.url);
      const sections = used.map(({ section }) => ({
        section_id: section.section_id,
        section_key: section.section_key,
      }));
      const profile = await coverUsed(t.actorSheetId, asset.url);
      const inUse = used.length > 0 || !!profile;
      if (inUse && !force) return { ok: false, status: 409, error: "in_use", sections, cover: !!profile };

      try {
        for (const { section } of used) {
          // Re-read just before writing so an edit saved since our scan isn't overwritten with
          // stale content. A save landing between this read and the write can still be lost
          // (Sheets has no compare-and-set); the window is a few milliseconds.
          const fresh = await model.findSectionById(t.actorSheetId, section.section_id);
          if (!fresh) continue;
          const content = parseContent(fresh.content);
          if (!containsUrl(content, asset.url)) continue;
          await model.updateSectionContent(t.actorSheetId, section.section_id, stripUrl(content, asset.url));
        }
        if (profile) await model.updateProfileCover(t.actorSheetId, profile.profile_id, "");
        // Row before file: if the file delete fails the asset is already gone from the library.
        await model.delete(t.actorSheetId, assetId);
      } finally {
        if (inUse) deps.invalidateCouple(t.coupleId);
      }
      await deps
        .storageFor(t.coupleId)
        .delete(asset.storage_key, asset.url)
        .catch((err) => console.error(`[website-assets] orphaned file ${asset.storage_key}`, err));
      return { ok: true };
    },
  };
}
