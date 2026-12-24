import { adapter, adminRefreshToken } from "../../config/database.js";
import { env } from "../../config/env.js";
import { createPlatformDriveGateway, type PlatformDriveGateway } from "./platform-drive.gateway.js";

let gateway: PlatformDriveGateway | undefined;

/**
 * Uses the Google grant the API already has for its sheets, so it needs no DRIVE_TOKEN_KEY (that key
 * is only for couples' own Drives). Available with every PHOTO_STORAGE value: files stored while
 * "drive" was on must still open, and be deletable, after switching back.
 */
export function platformDrive(): PlatformDriveGateway {
  gateway ??= createPlatformDriveGateway({
    adapter,
    credentials: { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET },
    refreshToken: adminRefreshToken,
  });
  return gateway;
}
