import type { ServiceKind, ServiceRequest, ServiceStatus } from "../data/service-requests-api";

export type Tone = "waiting" | "action" | "good" | "ended";

export interface RequestView {
  label: string;
  /** One plain sentence on what this means and what happens next. */
  text: string;
  tone: Tone;
  /** What the couple said no to: a quote, or a request that had none yet. */
  declineKind: "quote" | "request";
  canAccept: boolean;
  canDecline: boolean;
}

export const KIND_LABEL: Record<ServiceKind, string> = { design: "Custom design", domain: "Your own domain name" };

const DECLINABLE: ServiceStatus[] = ["received", "reviewing", "quoted"];

/** Today in Cambodia, as "YYYY-MM-DD". Quote dates are Cambodian calendar days, wherever the couple is. */
export function todayInCambodia(now: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Phnom_Penh", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/** A quote still counts on its last day. One with no readable date is left for the API to judge. */
export function quoteExpired(request: ServiceRequest, today: string): boolean {
  const until = request.quote?.validUntil;
  return request.status === "quoted" && !!until && until < today;
}

export function requestView(request: ServiceRequest, today: string): RequestView {
  const expired = quoteExpired(request, today);
  return {
    ...describe(request, expired),
    declineKind: request.quote ? "quote" : "request",
    canAccept: request.status === "quoted" && !!request.quote && !expired,
    canDecline: DECLINABLE.includes(request.status),
  };
}

function describe(request: ServiceRequest, expired: boolean): Pick<RequestView, "label" | "text" | "tone"> {
  switch (request.status) {
    case "received":
      return { label: "Request received", text: "We have your request. Next we will read it and prepare a quote.", tone: "waiting" };
    case "reviewing":
      return { label: "Preparing your quote", text: "Our team is looking at your request. The quote will show here.", tone: "waiting" };
    case "quoted":
      return expired
        ? {
            label: "Quote expired",
            text: "This quote is past its last day, so it can no longer be accepted. If you still want it, use the Help card on your Profile page to ask us for a new quote.",
            tone: "ended",
          }
        : { label: "Quote ready", text: "Please read the quote below. Nothing starts until you accept it.", tone: "action" };
    case "accepted":
      return { label: "Accepted", text: "Thank you. We will contact you to agree on payment with you directly.", tone: "good" };
    case "in_progress":
      return { label: "In progress", text: "Our team is working on it.", tone: "good" };
    case "delivered":
      return { label: "Delivered", text: "The work is done. If something needs a change, use the Help card on your Profile page.", tone: "good" };
    case "closed":
      return { label: "Closed", text: "This request is finished.", tone: "ended" };
    case "declined":
      if (request.closedBy === "admin") return { label: "Not possible", text: "We could not take this one on.", tone: "ended" };
      return request.quote
        ? { label: "Quote declined", text: "You said no to this quote. You can send a new request any time.", tone: "ended" }
        : { label: "Withdrawn", text: "You withdrew this request. You can send a new one any time.", tone: "ended" };
    default:
      return { label: "Updated", text: "This request was updated.", tone: "waiting" };
  }
}

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export function formatUsd(amount: number): string {
  return usd.format(amount);
}

const longDay = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** "2027-01-07" to "7 January 2027". The day never shifts with the reader's time zone. */
export function formatDay(value: string): string {
  const d = new Date(`${value.slice(0, 10)}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? value : longDay.format(d);
}

export interface QuoteLine {
  label: string;
  value: string;
}

/** The quote as rows to read. `amount` is apart because the screen shows it larger. */
export function quoteLines(request: ServiceRequest): { amount: string; lines: QuoteLine[] } | null {
  const q = request.quote;
  if (!q) return null;
  const lines: QuoteLine[] = [
    { label: "Cost each year", value: q.annualCost === null ? "None listed" : q.annualCost === 0 ? "None" : `${formatUsd(q.annualCost)} a year` },
    { label: "What you get", value: q.scope ?? "Not stated" },
    { label: "Timeline", value: q.timeline ?? "Not stated" },
    { label: "Rounds of changes", value: q.revisions === null ? "Not stated" : q.revisions === 0 ? "None" : String(q.revisions) },
    { label: "Not included", value: q.exclusions ?? "Nothing listed" },
    { label: "Valid until", value: q.validUntil ? formatDay(q.validUntil) : "Not stated" },
  ];
  return { amount: q.amount === null ? "Not stated" : formatUsd(q.amount), lines };
}
