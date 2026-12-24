import type { Readable } from "node:stream";
import { google, type drive_v3 } from "googleapis";
import { isNotFound } from "./drive-errors.js";
import type { DriveFileInfo } from "./drive.gateway.js";

export interface GoogleCredentials {
  clientId: string;
  clientSecret: string;
}

/** A googleapis Drive client for reads (lsdb has no download call). */
export function createDriveClient(credentials: GoogleCredentials, refreshToken: string): drive_v3.Drive {
  const auth = new google.auth.OAuth2(credentials.clientId, credentials.clientSecret);
  auth.setCredentials({ refresh_token: refreshToken });
  return google.drive({ version: "v3", auth });
}

/** null when the file is missing, in the trash, or not visible to this client. */
export async function statDriveFile(drive: drive_v3.Drive, fileId: string): Promise<(DriveFileInfo & { name: string }) | null> {
  try {
    const { data } = await drive.files.get({ fileId, fields: "name,mimeType,size,md5Checksum,trashed" });
    if (data.trashed || !data.mimeType) return null;
    return { name: data.name ?? "", mimeType: data.mimeType, size: Number(data.size ?? 0), etag: data.md5Checksum ?? "" };
  } catch (err) {
    if (isNotFound(err)) return null;
    throw err;
  }
}

export async function readDriveFile(drive: drive_v3.Drive, fileId: string): Promise<Readable> {
  const res = await drive.files.get({ fileId, alt: "media" }, { responseType: "stream" });
  return res.data as Readable;
}
