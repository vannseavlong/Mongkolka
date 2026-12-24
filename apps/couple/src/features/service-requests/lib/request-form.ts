import type { NewServiceRequest, ServiceKind } from "../data/service-requests-api";

/** The API's rules, repeated here only so a mistake shows before sending. The API checks everything again. */
export const SUMMARY_MIN = 10;
export const SUMMARY_MAX = 2000;
export const REASON_MAX = 2000;
const LINKS_MAX = 5;
const LINK_MAX_LENGTH = 500;

/** What the couple typed. `links` holds one link per line. */
export interface RequestFormValues {
  summary: string;
  links: string;
  domain: string;
  neededBy: string;
}

export const EMPTY_FORM: RequestFormValues = { summary: "", links: "", domain: "", neededBy: "" };

export type RequestFormErrors = Partial<Record<keyof RequestFormValues, string>>;

export function parseLinks(raw: string): string[] {
  return raw
    .split(/\s+/)
    .map((l) => l.trim())
    .filter(Boolean);
}

/** `today` is "YYYY-MM-DD". An empty result means the form can be sent. */
export function requestFormErrors(kind: ServiceKind, values: RequestFormValues, today: string): RequestFormErrors {
  const errors: RequestFormErrors = {};
  const length = values.summary.trim().length;
  if (length < SUMMARY_MIN) errors.summary = `Tell us a little more (at least ${SUMMARY_MIN} characters).`;
  else if (length > SUMMARY_MAX) errors.summary = `Please keep it under ${SUMMARY_MAX} characters.`;

  if (kind === "domain") {
    const domain = domainError(values.domain);
    if (domain) errors.domain = domain;
  } else {
    const links = linksError(parseLinks(values.links));
    if (links) errors.links = links;
  }

  if (values.neededBy && values.neededBy < today) errors.neededBy = "Pick today or a later date.";
  return errors;
}

export function toNewRequest(kind: ServiceKind, values: RequestFormValues): NewServiceRequest {
  return {
    kind,
    summary: values.summary.trim(),
    links: kind === "design" ? parseLinks(values.links) : [],
    domain: kind === "domain" ? values.domain.trim() : null,
    neededBy: values.neededBy || null,
  };
}

function linksError(links: string[]): string | null {
  if (links.length > LINKS_MAX) return `Please send up to ${LINKS_MAX} links.`;
  if (links.some((l) => l.length > LINK_MAX_LENGTH)) return `One link is too long (up to ${LINK_MAX_LENGTH} characters).`;
  if (links.some((l) => !isHttpsUrl(l))) return "Each link must start with https://";
  return null;
}

/** Also decides which saved links are shown as links. */
export function isHttpsUrl(value: string): boolean {
  try {
    return /^https:\/\//i.test(value) && !!new URL(value).hostname;
  } catch {
    return false;
  }
}

/** Letters, numbers and hyphens in any script, with an ending such as .com. The API has the final say. */
const DOMAIN = /^(?=.{4,253}$)([\p{L}\p{M}\p{N}]([\p{L}\p{M}\p{N}-]{0,61}[\p{L}\p{M}\p{N}])?\.)+[\p{L}\p{M}]([\p{L}\p{M}\p{N}-]*[\p{L}\p{M}\p{N}])$/u;

function domainError(raw: string): string | null {
  const host = raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/\/$/, "");
  if (!host) return "Tell us the name you would like.";
  return DOMAIN.test(host) ? null : "Write it like a website name, for example our-names.com";
}
