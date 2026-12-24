import { checkDomain, normalizeDomain } from "../../utils/domain.js";

/**
 * Pure rules for custom design and domain requests: statuses, transitions, validation and what each side may see.
 * No database and no clock of its own, so every rule is testable. The service wires it to the model.
 */

export const STATUSES = ["received", "reviewing", "quoted", "accepted", "in_progress", "delivered", "closed", "declined"] as const;
export type Status = (typeof STATUSES)[number];
export const isStatus = (v: unknown): v is Status => (STATUSES as readonly unknown[]).includes(v);

export const SUMMARY_MIN = 10;
export const TEXT_MAX = 2000;
export const LINKS_MAX = 5;
export const LINK_LENGTH_MAX = 500;
export const MONEY_MAX = 100_000;
export const HOURS_MAX = 10_000;
export const REVISIONS_MAX = 20;
export const OPEN_REQUESTS_MAX = 3;
export const REQUESTS_PER_DAY = 5;
export const DAY_MS = 24 * 60 * 60 * 1000;

type Maybe<T> = T | null | undefined;

/** A row as the sheet returns it: empty cells are null, date columns come back as full ISO strings. */
export interface ServiceRequestRow {
  request_id: string;
  couple_id: string;
  requested_by: string;
  kind: string;
  summary: string;
  reference_links?: unknown;
  desired_domain?: Maybe<string>;
  needed_by?: Maybe<string>;
  status: string;
  requested_at: string;
  quote_amount?: Maybe<number>;
  quote_annual_cost?: Maybe<number>;
  quote_scope?: Maybe<string>;
  quote_timeline?: Maybe<string>;
  quote_revisions?: Maybe<number>;
  quote_exclusions?: Maybe<string>;
  quote_valid_until?: Maybe<string>;
  quoted_at?: Maybe<string>;
  decided_at?: Maybe<string>;
  closed_reason?: Maybe<string>;
  closed_by?: Maybe<string>;
  admin_note?: Maybe<string>;
  hours_spent?: Maybe<number>;
  direct_cost?: Maybe<number>;
  amount_collected?: Maybe<number>;
}

export type FailureKind = "invalid" | "forbidden" | "not_found" | "conflict" | "rate_limited";
/** `code` is the machine-readable reason sent to the client, only where it must act on it. */
export type Failure = { ok: false; kind: FailureKind; message: string; code?: "quote_changed" | "quote_expired" };
export type Outcome<T> = { ok: true; value: T } | Failure;

export const fail = (kind: FailureKind, message: string, code?: Failure["code"]): Failure => ({ ok: false, kind, message, ...(code && { code }) });
const ok = <T>(value: T): Outcome<T> => ({ ok: true, value });

// ---- transitions ----

export type Action = "review" | "quote" | "accept" | "decline" | "start" | "deliver" | "close";

const TRANSITIONS: Record<Action, { from: readonly Status[]; to: Status }> = {
  review: { from: ["received"], to: "reviewing" },
  quote: { from: ["received", "reviewing", "quoted"], to: "quoted" },
  accept: { from: ["quoted"], to: "accepted" },
  decline: { from: ["received", "reviewing", "quoted"], to: "declined" },
  start: { from: ["accepted", "delivered"], to: "in_progress" },
  deliver: { from: ["in_progress"], to: "delivered" },
  close: { from: ["accepted", "in_progress", "delivered"], to: "closed" },
};

/** The status an admin asks for in `POST .../status`, and the action it stands for. */
const STATUS_ACTIONS: Partial<Record<Status, Action>> = {
  reviewing: "review",
  in_progress: "start",
  delivered: "deliver",
  closed: "close",
  declined: "decline",
};
export const actionForStatus = (status: unknown): Action | undefined => (isStatus(status) ? STATUS_ACTIONS[status] : undefined);

export const targetOf = (action: Action): Status => TRANSITIONS[action].to;

/** `repeat` means the action is already done: answered with the current row and nothing is written. */
export function plan(action: Action, status: string): Outcome<"apply" | "repeat"> {
  const t = TRANSITIONS[action];
  if ((t.from as readonly string[]).includes(status)) return ok("apply");
  if (status === t.to) return ok("repeat");
  return fail("conflict", `This request is ${status.replace("_", " ")}, so it cannot be changed to ${t.to.replace("_", " ")}`);
}

/** Still waiting on someone. Delivered work does not count: the couple cannot close it, so it must not block them. */
export const isOpen = (row: Pick<ServiceRequestRow, "status">) =>
  !["delivered", "closed", "declined"].includes(row.status);

/** Offers are made in Cambodia, so one is good until the end of its last day there (UTC+7), wherever the server runs. */
export function isQuoteExpired(validUntil: Maybe<string>, now: Date): boolean {
  const day = dateOnly(validUntil);
  // Fails closed: a missing or unreadable date (a hand-edited sheet) counts as expired.
  return !day || now.getTime() >= new Date(`${day}T00:00:00+07:00`).getTime() + DAY_MS;
}

/** Whether the quote the couple is answering is the one stored now. */
export function isSameQuote(seen: string, stored: Maybe<string>): boolean {
  return Boolean(stored) && Date.parse(seen) === Date.parse(stored as string);
}

/** Always later than the previous quote's stamp: it is how a couple's client tells two quotes apart. */
export function nextQuotedAt(previous: Maybe<string>, now: Date): string {
  const prev = previous ? Date.parse(previous) : NaN;
  return new Date(Number.isFinite(prev) ? Math.max(now.getTime(), prev + 1) : now.getTime()).toISOString();
}

// ---- validation ----

const isBlank = (v: unknown) => v === undefined || v === null || (typeof v === "string" && !v.trim());

function text(value: unknown, name: string, min = 1): Outcome<string> {
  if (isBlank(value)) return fail("invalid", `${name} is required`);
  if (typeof value !== "string") return fail("invalid", `${name} must be text`);
  const s = value.trim();
  if (s.length < min) return fail("invalid", `${name} must be at least ${min} characters`);
  if (s.length > TEXT_MAX) return fail("invalid", `${name} must be at most ${TEXT_MAX} characters`);
  return ok(s);
}

function amount(value: unknown, name: string, max: number): Outcome<number> {
  if (typeof value !== "number" || !Number.isFinite(value)) return fail("invalid", `${name} must be a number`);
  if (value < 0 || value > max) return fail("invalid", `${name} must be between 0 and ${max}`);
  // Compared through rounding because 0.29 * 100 is not exactly 29 in floating point.
  if (Number(value.toFixed(2)) !== value) return fail("invalid", `${name} can have at most two decimals`);
  return ok(value);
}

function day(value: unknown, name: string): Outcome<string> {
  // The round trip refuses dates that do not exist, such as 2027-02-30.
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || dateOnly(value) !== value) {
    return fail("invalid", `${name} must be a date like 2027-03-31`);
  }
  return ok(value);
}

/** Runs `check` unless the value is blank, which is stored as null. */
const optional = <T>(value: unknown, check: (v: unknown) => Outcome<T>): Outcome<T | null> => (isBlank(value) ? ok(null) : check(value));

/** Collects the checked fields of an object, or the first failure. */
function collect<T extends Record<string, unknown>>(fields: { [K in keyof T]: Outcome<T[K]> }): Outcome<T> {
  const out: Partial<T> = {};
  for (const key of Object.keys(fields) as Array<keyof T>) {
    const r = fields[key];
    if (!r.ok) return r;
    out[key] = r.value;
  }
  return ok(out as T);
}

function links(value: unknown): Outcome<string[]> {
  if (value === undefined || value === null) return ok([]);
  if (!Array.isArray(value)) return fail("invalid", "reference_links must be a list");
  if (value.length > LINKS_MAX) return fail("invalid", `reference_links can have at most ${LINKS_MAX} links`);
  const out: string[] = [];
  for (const item of value) {
    const link = typeof item === "string" ? item.trim() : "";
    if (link.length > LINK_LENGTH_MAX) return fail("invalid", `Each link must be at most ${LINK_LENGTH_MAX} characters`);
    // An admin will click these. The parsed form cannot hide its real host behind "name@" or invisible characters.
    const url = /^https:\/\/\S+$/i.test(link) && URL.canParse(link) ? new URL(link) : null;
    if (!url || url.username || url.password) return fail("invalid", "Each link must be a full https:// address");
    out.push(url.href);
  }
  return ok(out);
}

function domain(value: unknown, rootDomain: string): Outcome<string> {
  const name = typeof value === "string" ? normalizeDomain(value) : "";
  const check = checkDomain(name, rootDomain);
  if (check === "reserved_domain") return fail("invalid", "That address belongs to the platform");
  if (check !== "ok") return fail("invalid", "desired_domain must be a domain name like our-wedding.com");
  return ok(name);
}

const asRecord = (v: unknown) => (v && typeof v === "object" ? v : {}) as Record<string, unknown>;

/** Only the wanted name is recorded. Nobody checks here whether it is free to buy. */
export function validateIntake(input: unknown, rootDomain = "") {
  const b = asRecord(input);
  const kind = b.kind;
  if (kind !== "design" && kind !== "domain") return fail("invalid", "kind must be design or domain");
  if (kind === "domain" && isBlank(b.desired_domain)) return fail("invalid", "desired_domain is required");
  return collect({
    kind: ok<"design" | "domain">(kind),
    summary: text(b.summary, "summary", SUMMARY_MIN),
    reference_links: links(b.reference_links),
    desired_domain: optional(b.desired_domain, (v) => domain(v, rootDomain)),
    needed_by: optional(b.needed_by, (v) => day(v, "needed_by")),
  });
}

/** A quote replaces the previous one completely, so an optional field left out is cleared. */
export function validateQuote(input: unknown, now: Date) {
  const b = asRecord(input);
  const quote = collect({
    quote_amount: amount(b.quote_amount, "quote_amount", MONEY_MAX),
    quote_annual_cost: optional(b.quote_annual_cost, (v) => amount(v, "quote_annual_cost", MONEY_MAX)),
    quote_scope: text(b.quote_scope, "quote_scope"),
    quote_timeline: text(b.quote_timeline, "quote_timeline"),
    quote_revisions: Number.isInteger(b.quote_revisions)
      ? amount(b.quote_revisions, "quote_revisions", REVISIONS_MAX)
      : fail("invalid", "quote_revisions must be a whole number"),
    quote_exclusions: optional(b.quote_exclusions, (v) => text(v, "quote_exclusions")),
    quote_valid_until: day(b.quote_valid_until, "quote_valid_until"),
  });
  if (quote.ok && isQuoteExpired(quote.value.quote_valid_until, now)) return fail("invalid", "quote_valid_until is already past");
  return quote;
}

export const validateReason = (value: unknown) => optional(value, (v) => text(v, "reason"));

const TRACKING = {
  admin_note: (v: unknown) => text(v, "admin_note"),
  hours_spent: (v: unknown) => amount(v, "hours_spent", HOURS_MAX),
  direct_cost: (v: unknown) => amount(v, "direct_cost", MONEY_MAX),
  amount_collected: (v: unknown) => amount(v, "amount_collected", MONEY_MAX),
};

/** Only the fields sent are changed; an empty one is cleared. */
export function validateTracking(input: unknown): Outcome<Record<string, string | number | null>> {
  const b = asRecord(input);
  const fields: Record<string, Outcome<string | number | null>> = {};
  for (const [name, check] of Object.entries(TRACKING)) {
    if (b[name] !== undefined) fields[name] = optional<string | number>(b[name], check);
  }
  if (!Object.keys(fields).length) return fail("invalid", `Send at least one of: ${Object.keys(TRACKING).join(", ")}`);
  return collect(fields);
}

// ---- what each side sees ----

/** The sheet layer turns `2027-01-05` into a full UTC timestamp when it reads a date column back. */
export function dateOnly(value: Maybe<string>): string | null {
  const t = value ? new Date(value) : null;
  return t && Number.isFinite(t.getTime()) ? t.toISOString().slice(0, 10) : null;
}

const numberOrNull = (v: Maybe<number>) => (typeof v === "number" && Number.isFinite(v) ? v : null);

/** An explicit list on purpose: a column added later stays hidden from the couple until someone decides otherwise. */
export function toCouple(row: ServiceRequestRow) {
  return {
    request_id: row.request_id,
    kind: row.kind,
    summary: row.summary,
    reference_links: Array.isArray(row.reference_links) ? (row.reference_links as string[]) : [],
    desired_domain: row.desired_domain || null,
    needed_by: dateOnly(row.needed_by),
    status: row.status,
    requested_at: row.requested_at,
    quote_amount: numberOrNull(row.quote_amount),
    quote_annual_cost: numberOrNull(row.quote_annual_cost),
    quote_scope: row.quote_scope || null,
    quote_timeline: row.quote_timeline || null,
    quote_revisions: numberOrNull(row.quote_revisions),
    quote_exclusions: row.quote_exclusions || null,
    quote_valid_until: dateOnly(row.quote_valid_until),
    quoted_at: row.quoted_at || null,
    decided_at: row.decided_at || null,
    closed_reason: row.closed_reason || null,
    closed_by: row.closed_by || null,
  };
}

export function toAdmin(row: ServiceRequestRow, couple: Record<string, unknown> | null | undefined) {
  const names = [couple?.partner1_name, couple?.partner2_name].filter(Boolean).join(" & ");
  const slug = (couple?.slug as string | undefined) || null;
  return {
    ...toCouple(row),
    couple_id: row.couple_id,
    requested_by: row.requested_by,
    admin_note: row.admin_note || null,
    hours_spent: numberOrNull(row.hours_spent),
    direct_cost: numberOrNull(row.direct_cost),
    amount_collected: numberOrNull(row.amount_collected),
    couple_name: names || slug || "Unknown couple",
    couple_slug: slug,
  };
}
