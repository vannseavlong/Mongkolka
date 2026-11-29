import { domainToASCII } from "node:url";

/** Longer than any URL worth pasting. Checked first: the clean-up regexes are slow on huge input. */
const MAX_INPUT_LENGTH = 2048;

/** Labels of letters/digits/hyphens, ending in a TLD that is not numeric (so an IP address is refused). */
const DOMAIN_PATTERN =
  /^(?=.{4,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+([a-z]{2,63}|xn--[a-z0-9-]{2,59})$/;

/** Hosts the public site treats as its own (apps/web `isMainHost`): a couple can never claim them. */
const RESERVED_SUFFIXES = ["web.app", "firebaseapp.com", "localhost"];

/** What an admin pasted ("https://www.Name.com/x") reduced to the one hostname we store. */
export function normalizeDomain(raw: string): string {
  if (raw.length > MAX_INPUT_LENGTH) return "";
  let host = raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/[/?#].*$/, "");
  // Non-Latin names (Khmer, accented) are stored in their "xn--" form, as DNS and browsers use them.
  // Converted before the clean-up below: full-width letters and dots only then look like "www.".
  if (/[^\p{ASCII}]/u.test(host)) host = domainToASCII(host) || host;
  return host.replace(/\.$/, "").replace(/^www\./, "");
}

export type DomainCheck = "ok" | "invalid_domain" | "reserved_domain";

/** `rootDomain` is the platform's own domain (env `ROOT_DOMAIN`); it and its subdomains are reserved. */
export function checkDomain(domain: string, rootDomain = ""): DomainCheck {
  const root = normalizeDomain(rootDomain).replace(/:\d+$/, "");
  const reserved = root ? [...RESERVED_SUFFIXES, root] : RESERVED_SUFFIXES;
  if (reserved.some((s) => domain === s || domain.endsWith(`.${s}`))) return "reserved_domain";
  return DOMAIN_PATTERN.test(domain) ? "ok" : "invalid_domain";
}
