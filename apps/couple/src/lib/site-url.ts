// Builds URLs for a couple's public wedding site. Sites are served by path on the main site
// (e.g. "mongkolka.web.app/vutha-nita"); apps/web is a static export and Firebase Hosting
// rewrites /<slug> to its client-rendered site shell. NEXT_PUBLIC_ROOT_DOMAIN must be set in
// production builds (see .env.production); it falls back to "localhost:3000" for local dev.
export const ROOT_DOMAIN = process.env.NEXT_PUBLIC_ROOT_DOMAIN ?? "localhost:3000";
const PROTOCOL = ROOT_DOMAIN.startsWith("localhost") ? "http" : "https";

/** The couple's site address without protocol, e.g. "mongkolka.web.app/vutha-nita". */
export function siteHost(slug: string): string {
  return `${ROOT_DOMAIN}/${slug}`;
}

/** The couple's site URL, e.g. "https://mongkolka.web.app/vutha-nita". */
export function siteOrigin(slug: string): string {
  return `${PROTOCOL}://${siteHost(slug)}`;
}

/** The privacy policy and terms live on the main site. */
export const PRIVACY_URL = `${PROTOCOL}://${ROOT_DOMAIN}/privacy`;
export const TERMS_URL = `${PROTOCOL}://${ROOT_DOMAIN}/terms`;

/** Full-page preview of a template, e.g. "https://mongkolka.web.app/templates/preview/grace". */
export function templatePreviewUrl(slug: string): string {
  return `${PROTOCOL}://${ROOT_DOMAIN}/templates/preview/${slug}`;
}

// Query values read as "spaces, not %20": encodeURIComponent still escapes everything else (so a
// literal "&" in a name cannot be mistaken for a param separator), just not in the noisy
// form-urlencoded space encoding.
function encodeQueryValue(value: string): string {
  return encodeURIComponent(value).replace(/%20/g, "+");
}

/** True when the names are plain ASCII: they read fine in a link, so no invitation code is needed. */
export function isPlainLinkName(names: string[]): boolean {
  return names.every((n) => /^[\x20-\x7e]*$/.test(n));
}

/**
 * A guest's personalized invitation link. Plain English names stay readable:
 * "https://mongkolka.web.app/vutha-nita?name=Guest+1,Chea" (a guest and their plus-one are comma-joined).
 * Khmer names would grow about 9 characters per letter, so those use the short code the server keeps
 * for the guest: "https://mongkolka.web.app/vutha-nita?g=k7f3q9xmpa".
 */
export function buildInviteLink(slug: string, target: { names: string[] } | { code: string }): string {
  if ("code" in target) return `${siteOrigin(slug)}?g=${encodeURIComponent(target.code)}`;
  return `${siteOrigin(slug)}?name=${target.names.filter(Boolean).map(encodeQueryValue).join(",")}`;
}
