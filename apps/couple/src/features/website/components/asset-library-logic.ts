/** Pure helpers for the asset library (no React, no network) so they can be unit-tested later. */

export interface WebsiteAsset {
  asset_id: string;
  url: string;
  mime: string;
  size_bytes: number;
  width: number | null;
  height: number | null;
  created_at: string | null;
}

export interface AssetUsage {
  sections: { section_id: string; section_key: string }[];
  cover: boolean;
}

/** Limits enforced by the API (GET /couple/api/website/assets/limits). The server is the source of truth. */
export interface AssetLimits {
  maxPerCouple: number;
  maxBytes: number;
  maxDimension: number;
  /** Compression quality in percent, applied in the browser before upload. */
  webpQuality: number;
  /** Longest side in pixels that a photo is scaled down to before upload. */
  resizeTo: number;
}

/** Shown only until the real limits load; they match the API defaults. */
export const DEFAULT_ASSET_LIMITS: AssetLimits = {
  maxPerCouple: 100,
  maxBytes: 8 * 1024 * 1024,
  maxDimension: 12000,
  webpQuality: 80,
  resizeTo: 2048,
};
export const ASSET_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
export const ASSET_ACCEPT = ASSET_TYPES.join(",");

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

/** Friendly message for a file that can never be uploaded (wrong type or empty), or null. Size is checked after optimizing. */
export function validateAssetFile(file: { name: string; type: string; size: number }): string | null {
  if (!ASSET_TYPES.includes(file.type)) return `${file.name}: only JPEG, PNG, WebP or GIF images are supported.`;
  if (file.size === 0) return `${file.name}: the file is empty.`;
  return null;
}

/** Message when the file (after optimizing) is over the server size limit, else null. */
export function sizeError(file: { name: string; size: number }, limits: AssetLimits): string | null {
  return file.size > limits.maxBytes
    ? `${file.name}: ${formatBytes(file.size)} is over the ${formatBytes(limits.maxBytes)} limit, even after converting to WebP.`
    : null;
}

/** Friendly message for an upload failure from the API. */
export function uploadErrorMessage(status: number, fallback?: string, limits: AssetLimits = DEFAULT_ASSET_LIMITS): string {
  switch (status) {
    case 400:
      return "That file could not be read. Try a different image.";
    case 409:
      return `Your library is full (${limits.maxPerCouple} images). Delete some to upload more.`;
    case 413:
      return `Too large. Images must be under ${formatBytes(limits.maxBytes)} and ${limits.maxDimension} pixels on the longest side.`;
    case 415:
      return "Unsupported file type. Use JPEG, PNG, WebP or GIF.";
    case 424:
      return "Connect your Google Drive on the Storage page first. Your photos are saved there.";
    case 502:
      return "Your Google Drive did not take this photo. Check that it has free space, then try again.";
    case 0:
      return "Network error. Check your connection and try again.";
    default:
      return fallback || "Upload failed. Please try again.";
  }
}

/** Splits picked files into those to upload (capped by remaining quota) and rejection messages. */
export function planUploads<F extends { name: string; type: string; size: number }>(
  files: F[],
  existingCount: number,
  limits: AssetLimits = DEFAULT_ASSET_LIMITS,
): { accepted: F[]; rejected: string[] } {
  const accepted: F[] = [];
  const rejected: string[] = [];
  let room = Math.max(0, limits.maxPerCouple - existingCount);
  for (const file of files) {
    const problem = validateAssetFile(file);
    if (problem) rejected.push(problem);
    else if (room <= 0) rejected.push(`${file.name}: your library is full (${limits.maxPerCouple} images).`);
    else {
      accepted.push(file);
      room -= 1;
    }
  }
  return { accepted, rejected };
}

/** Moves item `from` to `to`; returns the same array when the move is a no-op or out of range. */
export function moveItem<T>(list: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return list;
  const next = list.slice();
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item as T);
  return next;
}

/** Photo URLs stored in a gallery section's content (ignores anything that is not a string). */
export function photosOf(content: unknown): string[] {
  const photos = content && typeof content === "object" ? (content as { photos?: unknown }).photos : undefined;
  return Array.isArray(photos) ? photos.filter((p): p is string => typeof p === "string") : [];
}

/** Adds the url when absent, removes it when present. */
export function togglePhoto(photos: string[], url: string): string[] {
  return photos.includes(url) ? photos.filter((p) => p !== url) : [...photos, url];
}

export const ASSET_UPLOAD_TIMEOUT_MS = 60_000;

/** Message when an image is larger than the server accepts on its longest side, else null. */
export function dimensionsError(name: string, width: number, height: number, limits: AssetLimits = DEFAULT_ASSET_LIMITS): string | null {
  return Math.max(width, height) > limits.maxDimension
    ? `${name}: ${width}x${height} pixels is over the ${limits.maxDimension} pixel limit. Resize it and try again.`
    : null;
}

/** True for a well-formed http(s) URL. */
export function isHttpUrl(value: string): boolean {
  try {
    const u = new URL(value.trim());
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

export const URL_ERROR = "Enter a full address starting with http:// or https://";

/** Returns `incoming` without URLs already in `existing` (and without repeats within itself). */
export function newUrlsOnly(existing: string[], incoming: string[]): string[] {
  const seen = new Set(existing);
  return incoming.filter((u) => (seen.has(u) ? false : (seen.add(u), true)));
}
