import type { Readable } from "node:stream";
import { buildDriveDownloadUrl, extractDriveFileId, type SheetAdapter } from "longcelot-sheet-db";
import type { drive_v3 } from "googleapis";
import { createDriveClient, readDriveFile, statDriveFile, type GoogleCredentials } from "./drive-reader.js";
import type { DriveFileInfo } from "./drive.gateway.js";

export type PlatformFileInfo = DriveFileInfo & { name: string };

/** The platform's own Drive: the Google account that also owns the admin sheet. */
export interface PlatformDriveGateway {
  /** Returns the Drive file id. */
  upload(file: { filename: string; mimeType: string; folder: string; body: Buffer }): Promise<string>;
  /** Deletes any file the grant can see, spreadsheets included. Callers must check the file first. */
  remove(fileId: string): Promise<void>;
  /** null when the file is not in the platform Drive. */
  stat(fileId: string): Promise<PlatformFileInfo | null>;
  read(fileId: string): Promise<Readable>;
}

interface Deps {
  /** The root adapter: it has no actor, which makes lsdb use the admin client. */
  adapter: Pick<SheetAdapter, "upload" | "deleteFile">;
  credentials: GoogleCredentials;
  refreshToken: () => string;
  uploadTimeoutMs?: number;
  createClient?: typeof createDriveClient;
}

export function createPlatformDriveGateway(deps: Deps): PlatformDriveGateway {
  const timeoutMs = deps.uploadTimeoutMs ?? 60_000;
  let client: drive_v3.Drive | undefined;
  const reader = () => (client ??= (deps.createClient ?? createDriveClient)(deps.credentials, deps.refreshToken()));

  // lsdb sets no timeout, so a stuck connection would hang the guest's upload instead of falling
  // back. If the upload finishes later anyway, a private unused copy stays in Drive.
  async function withTimeout<T>(work: Promise<T>): Promise<T> {
    let timer: NodeJS.Timeout | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error(`Drive upload took longer than ${timeoutMs} ms`)), timeoutMs);
    });
    try {
      return await Promise.race([work, timeout]);
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    async upload(file) {
      const url = await withTimeout(
        deps.adapter.upload(file.body, {
          filename: file.filename,
          mimeType: file.mimeType,
          folder: file.folder,
          public: false,
          linkFormat: "download",
        }),
      );
      const fileId = extractDriveFileId(url);
      if (!fileId) throw new Error("Drive upload returned no file id");
      return fileId;
    },
    async remove(fileId) {
      await deps.adapter.deleteFile(buildDriveDownloadUrl(fileId));
    },
    stat: async (fileId) => statDriveFile(reader(), fileId),
    read: async (fileId) => readDriveFile(reader(), fileId),
  };
}
