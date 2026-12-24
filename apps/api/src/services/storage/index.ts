import { env } from "../../config/env.js";
import { createLocalStorage } from "./local.driver.js";
import { createS3Storage } from "./s3.driver.js";
import { createCoupleStorage } from "../drive/couple-storage.js";
import { driveEnabled, driveRuntime } from "../drive/drive.runtime.js";
import { isOwnKey } from "./own-key.js";
import type { PhotoStorage } from "./storage.types.js";

export type { PhotoStorage } from "./storage.types.js";

function build(): PhotoStorage {
  if (env.PHOTO_STORAGE === "s3") {
    const missing = ["S3_BUCKET", "S3_ACCESS_KEY_ID", "S3_SECRET_ACCESS_KEY", "S3_PUBLIC_BASE_URL"].filter(
      (k) => !env[k as keyof typeof env],
    );
    if (missing.length) throw new Error(`PHOTO_STORAGE=s3 but missing: ${missing.join(", ")}`);
    return createS3Storage({
      endpoint: env.S3_ENDPOINT,
      region: env.S3_REGION,
      bucket: env.S3_BUCKET,
      accessKeyId: env.S3_ACCESS_KEY_ID,
      secretAccessKey: env.S3_SECRET_ACCESS_KEY,
      publicBaseUrl: env.S3_PUBLIC_BASE_URL,
    });
  }
  return createLocalStorage(env.PHOTO_LOCAL_DIR, env.PUBLIC_API_URL);
}

let instance: PhotoStorage | undefined;

/** Lazily built so a bad S3 config only fails the photo endpoints, not API startup. */
export function photoStorage(): PhotoStorage {
  instance ??= build();
  return instance;
}

/** The key of a stored file is read from a sheet, so a delete must stay inside this couple's own folder. */
function ownFolderOnly(coupleId: string, storage: PhotoStorage): PhotoStorage {
  return {
    put: (key, body, mimeType) => storage.put(key, body, mimeType),
    async delete(key, url) {
      if (!isOwnKey(coupleId, key)) {
        console.error(`[storage] refused to delete a file outside the folder of couple ${coupleId}`);
        return;
      }
      await storage.delete(key, url);
    },
  };
}

/**
 * Storage for one couple's files. Where Drive is set up (DRIVE_TOKEN_KEY), every new file goes to the couple's own
 * Google Drive and is refused with DriveNotConnectedError until they connect one: never to the platform's Drive or
 * the server's disk. The PHOTO_STORAGE driver then only deletes older files. Without Drive (local development) it
 * takes everything. Keys passed in must start with `couples/<coupleId>/`.
 */
export function storageFor(coupleId: string): PhotoStorage {
  const older = ownFolderOnly(coupleId, photoStorage());
  if (!driveEnabled()) return older;
  const drive = driveRuntime();
  return createCoupleStorage({
    coupleId,
    older,
    drive: drive.gateway,
    isConnected: drive.isConnected,
    markNeedsReconnect: drive.markNeedsReconnect,
    publicApiUrl: env.PUBLIC_API_URL,
  });
}
