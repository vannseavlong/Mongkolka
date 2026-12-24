import type { PhotoStorage } from "../storage/storage.types.js";
import { driveFolderFor } from "./couple-storage.js";
import { isNotFound } from "./drive-errors.js";
import { buildMediaUrl, isServableImage, isValidCoupleId, parseMediaUrl, PLATFORM_OWNER } from "./media-url.js";
import type { PlatformDriveGateway } from "./platform-drive.gateway.js";

export const PLATFORM_ROOT_FOLDER = "Mongkolka uploads";

export interface PlatformStorageDeps {
  coupleId: string;
  /** Local disk or S3. Takes new files when `writeToDrive` is off or Drive refuses one, and deletes its own older files. */
  inner: PhotoStorage;
  drive: Pick<PlatformDriveGateway, "upload" | "remove" | "stat">;
  /** True when PHOTO_STORAGE=drive. Deletes of Drive files work either way. */
  writeToDrive: boolean;
  publicApiUrl: string;
  log?: (msg: string) => void;
}

// Only the message: Google errors carry the whole request.
const reason = (err: unknown) => (err instanceof Error ? err.message : String(err));

/** One couple's files in the platform's own Drive, served through /media/platform/<file id>. */
export function createPlatformStorage(d: PlatformStorageDeps): PhotoStorage {
  const log = d.log ?? ((msg) => console.error(msg));
  // Marks whose file it is. A couple id has no dot, so one couple's prefix never matches another's.
  const ownerPrefix = `${d.coupleId}.`;

  return {
    async put(key, body, mimeType) {
      if (d.writeToDrive) {
        try {
          if (!isValidCoupleId(d.coupleId)) throw new Error("invalid couple id");
          const fileId = await d.drive.upload({
            filename: `${ownerPrefix}${key.split("/").pop() ?? key}`,
            mimeType,
            folder: driveFolderFor(key, `${PLATFORM_ROOT_FOLDER}/${d.coupleId}`),
            body,
          });
          return buildMediaUrl(d.publicApiUrl, PLATFORM_OWNER, fileId);
        } catch (err) {
          log(`[platform-storage] Drive upload failed for ${key}; saved on local disk, which may not last: ${reason(err)}`);
        }
      }
      return d.inner.put(key, body, mimeType);
    },

    async delete(key, url) {
      const fileId = parseMediaUrl(url, PLATFORM_OWNER);
      if (!fileId) {
        // The key is read from a sheet, so check that it stays inside this couple's own folder.
        if (!key.startsWith(`couples/${d.coupleId}/`) || key.split("/").includes("..")) {
          log(`[platform-storage] refused to delete a file outside the folder of couple ${d.coupleId}`);
          return;
        }
        return d.inner.delete(key, url);
      }
      try {
        // The url comes from a sheet and the grant can also delete every spreadsheet the platform
        // owns, so only an image stored for this same couple is ever removed.
        const info = await d.drive.stat(fileId);
        if (!info) return;
        if (!isServableImage(info.mimeType) || !info.name.startsWith(ownerPrefix)) {
          log(`[platform-storage] refused to delete Drive file ${fileId}: not an upload of couple ${d.coupleId}`);
          return;
        }
        await d.drive.remove(fileId);
      } catch (err) {
        if (isNotFound(err)) return;
        log(`[platform-storage] could not delete Drive file ${fileId}: ${reason(err)}`);
      }
    },
  };
}
