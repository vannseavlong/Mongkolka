export const PHOTO_STORAGE_VALUES = ["local", "s3", "drive"] as const;
export type PhotoStorageKind = (typeof PHOTO_STORAGE_VALUES)[number];

/** Blank means local. A typo must stop startup: quietly using local disk is how photos get lost. */
export function parsePhotoStorage(value: string | undefined): PhotoStorageKind {
  const wanted = value?.trim() || "local";
  const kind = PHOTO_STORAGE_VALUES.find((v) => v === wanted);
  if (!kind) throw new Error(`PHOTO_STORAGE must be one of ${PHOTO_STORAGE_VALUES.join(", ")} (got "${wanted}")`);
  return kind;
}

export const env = {
  PORT: process.env.PORT ?? "4000",
  // Render sets RENDER=true itself. It means Cloudflare is in front of us (see utils/client-ip.ts).
  ON_RENDER: Boolean(process.env.RENDER),

  JWT_SECRET: process.env.JWT_SECRET ?? "",
  // How long a login token lasts. The portals clear it on a 401 and ask the user to sign in again.
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN?.trim() || "7d",

  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID ?? "",
  GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET ?? "",
  // Redirect URI for the backend's own Sheets/Drive OAuth (same one used by `lsdb sync`) —
  // distinct from the three portal login redirect URIs below.
  GOOGLE_REDIRECT_URI: process.env.GOOGLE_REDIRECT_URI ?? "http://localhost:3000/auth/callback",

  ADMIN_SHEET_ID: process.env.ADMIN_SHEET_ID ?? "",

  ADMIN_GOOGLE_REDIRECT_URI:
    process.env.ADMIN_GOOGLE_REDIRECT_URI ?? "http://localhost:4000/admin/auth/callback",
  COUPLE_GOOGLE_REDIRECT_URI:
    process.env.COUPLE_GOOGLE_REDIRECT_URI ?? "http://localhost:4000/couple/auth/callback",
  VENDOR_GOOGLE_REDIRECT_URI:
    process.env.VENDOR_GOOGLE_REDIRECT_URI ?? "http://localhost:4000/vendor/auth/callback",

  // The platform's own domain (e.g. "mongkolka.com"): couples cannot claim it or its subdomains.
  ROOT_DOMAIN: process.env.ROOT_DOMAIN ?? "",

  ADMIN_FRONTEND_URL: process.env.ADMIN_FRONTEND_URL ?? "http://localhost:3001",
  COUPLE_FRONTEND_URL: process.env.COUPLE_FRONTEND_URL ?? "http://localhost:3002",
  VENDOR_FRONTEND_URL: process.env.VENDOR_FRONTEND_URL ?? "http://localhost:3003",

  // Guest photo storage. "local" writes under PHOTO_LOCAL_DIR and serves /uploads from this
  // API (fine for dev/pilot, single instance); "s3" targets any S3-compatible bucket (R2, S3);
  // "drive" uses the platform's own Google Drive. See docs/operations/photo-storage.md.
  PHOTO_STORAGE: parsePhotoStorage(process.env.PHOTO_STORAGE),
  PHOTO_LOCAL_DIR: process.env.PHOTO_LOCAL_DIR ?? "uploads",
  // Public base URL of this API, used to build local photo URLs.
  PUBLIC_API_URL: process.env.PUBLIC_API_URL ?? `http://localhost:${process.env.PORT ?? "4000"}`,
  S3_ENDPOINT: process.env.S3_ENDPOINT ?? "",
  S3_REGION: process.env.S3_REGION ?? "auto",
  S3_BUCKET: process.env.S3_BUCKET ?? "",
  S3_ACCESS_KEY_ID: process.env.S3_ACCESS_KEY_ID ?? "",
  S3_SECRET_ACCESS_KEY: process.env.S3_SECRET_ACCESS_KEY ?? "",
  // Public/CDN base URL objects are readable from, e.g. https://photos.example.com
  S3_PUBLIC_BASE_URL: process.env.S3_PUBLIC_BASE_URL ?? "",

  // Website image library limits (couple portal uploads). Read through
  // modules/website-assets/website-assets.limits.ts, which clamps them to safe ceilings.
  ASSET_MAX_MB: process.env.ASSET_MAX_MB ?? "",
  ASSET_MAX_DIMENSION: process.env.ASSET_MAX_DIMENSION ?? "",
  ASSET_MAX_PER_COUPLE: process.env.ASSET_MAX_PER_COUPLE ?? "",

  // Per-couple Google Drive storage. DRIVE_TOKEN_KEY is a base64 32-byte key (openssl rand -base64 32)
  // that encrypts couples' refresh tokens; DRIVE_TOKEN_KEY_PREV keeps old tokens readable while rotating.
  DRIVE_TOKEN_KEY: process.env.DRIVE_TOKEN_KEY ?? "",
  DRIVE_TOKEN_KEY_PREV: process.env.DRIVE_TOKEN_KEY_PREV ?? "",
  // Redirect URI of the separate "Connect Google Drive" consent (must be listed in the Google OAuth client).
  DRIVE_GOOGLE_REDIRECT_URI:
    process.env.DRIVE_GOOGLE_REDIRECT_URI ?? "http://localhost:4000/couple/api/drive/callback",

  LSDB_TOKENS_FILE: process.env.LSDB_TOKENS_FILE ?? ".lsdb-tokens.json",
};
