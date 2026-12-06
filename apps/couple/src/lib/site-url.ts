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

/** Full-page preview of a template, e.g. "https://mongkolka.web.app/templates/preview/grace". */
export function templatePreviewUrl(slug: string): string {
  return `${PROTOCOL}://${ROOT_DOMAIN}/templates/preview/${slug}`;
}

/**
 * A guest's personalized invitation link, e.g. "https://mongkolka.web.app/vutha-nita?g=k7f3q9xmpa".
 * The code stands for the guest (and plus-one) on the server, so the link stays short and ASCII
 * whatever the name: a Khmer name would otherwise grow about 9 characters per letter.
 */
export function buildInviteLink(slug: string, code: string): string {
  return `${siteOrigin(slug)}?g=${encodeURIComponent(code)}`;
}
