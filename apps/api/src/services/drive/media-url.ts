const FILE_ID = /^[A-Za-z0-9_-]{10,128}$/;
const COUPLE_ID = /^[A-Za-z0-9_-]{1,64}$/;

/** Takes the couple id's place in /media/<owner>/<file id> for files in the platform's own Drive. */
export const PLATFORM_OWNER = "platform";

/** The image types uploads are validated for. Nothing else in a Drive is ever served. */
const SERVABLE = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

export function isServableImage(mimeType: string): boolean {
  return SERVABLE.has(mimeType);
}

export function isValidFileId(v: string): boolean {
  return FILE_ID.test(v);
}

/** The reserved platform owner is not a couple. */
export function isValidCoupleId(v: string): boolean {
  return v !== PLATFORM_OWNER && COUPLE_ID.test(v);
}

/** Public URL a Drive-backed file is served from (our /media route, never a raw Drive link). */
export function buildMediaUrl(publicApiUrl: string, coupleId: string, fileId: string): string {
  return `${publicApiUrl.replace(/\/$/, "")}/media/${coupleId}/${fileId}`;
}

/** The file id from a URL built by buildMediaUrl for this couple (or the platform); null for any other URL. */
export function parseMediaUrl(url: string | undefined, coupleId: string): string | null {
  if (!url) return null;
  const m = /\/media\/([^/?#]+)\/([^/?#]+)$/.exec(url);
  if (!m || m[1] !== coupleId || !isValidFileId(m[2] as string)) return null;
  return m[2] as string;
}
