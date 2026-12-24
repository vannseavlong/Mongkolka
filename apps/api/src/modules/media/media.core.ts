import type { Readable } from "node:stream";
import { isServableImage, isValidCoupleId, isValidFileId, PLATFORM_OWNER } from "../../services/drive/media-url.js";
import type { DriveGateway } from "../../services/drive/drive.gateway.js";
import type { PlatformDriveGateway } from "../../services/drive/platform-drive.gateway.js";

export type MediaResult =
  | { status: 404 }
  | { status: 304; etag: string }
  | { status: 200; mimeType: string; size: number; etag: string; stream: Readable };

type FileSource = Pick<PlatformDriveGateway, "read"> & { stat(fileId: string): ReturnType<DriveGateway["stat"]> };

export interface MediaDeps {
  /** Couples' own Drives; null when that feature is off (no DRIVE_TOKEN_KEY). */
  couples: { drive: Pick<DriveGateway, "stat" | "read">; isConnected: (coupleId: string) => Promise<boolean> } | null;
  platform: Pick<PlatformDriveGateway, "read" | "stat">;
}

/**
 * Serves one Drive file, from a couple's Drive or the platform's (owner "platform").
 * A couple's file is read with the couple's own token, and a drive.file token only sees files this
 * app created in that Drive, so a file id from another couple (or any unrelated file) simply is not
 * found here. The platform's grant also sees every couple's spreadsheet, so there the image type
 * check is what keeps them private. Every refusal is the same 404, so a caller cannot tell a hidden
 * file from a missing one.
 */
export function createMediaCore(deps: MediaDeps) {
  /** The platform's account may hold other pictures; only uploads carry a "<couple id>." name. */
  async function platformUpload(fileId: string) {
    const info = await deps.platform.stat(fileId);
    return info && /^[^.]+\../.test(info.name) && isValidCoupleId(info.name.split(".")[0] ?? "") ? info : null;
  }

  async function sourceFor(owner: string): Promise<FileSource | null> {
    if (owner === PLATFORM_OWNER) return { stat: platformUpload, read: deps.platform.read };
    const { couples } = deps;
    if (!couples || !isValidCoupleId(owner) || !(await couples.isConnected(owner))) return null;
    return { stat: (id) => couples.drive.stat(owner, id), read: (id) => couples.drive.read(owner, id) };
  }

  return async function serve(owner: string, fileId: string, ifNoneMatch?: string): Promise<MediaResult> {
    if (!isValidFileId(fileId)) return { status: 404 };
    const source = await sourceFor(owner);
    if (!source) return { status: 404 };

    const info = await source.stat(fileId);
    if (!info || !isServableImage(info.mimeType)) return { status: 404 };

    const etag = info.etag ? `"${info.etag}"` : "";
    if (etag && ifNoneMatch?.split(",").some((t) => t.trim() === etag)) return { status: 304, etag };

    return { status: 200, mimeType: info.mimeType, size: info.size, etag, stream: await source.read(fileId) };
  };
}
