import type { Quote, RequestKind, RequestStatus, Tracking } from "../data/schema";

export const STATUS_LABEL: Record<RequestStatus, string> = {
  received: "New",
  reviewing: "In review",
  quoted: "Quote sent",
  accepted: "Accepted",
  in_progress: "In progress",
  delivered: "Delivered",
  closed: "Closed",
  declined: "Declined",
};

export const KIND_LABEL: Record<RequestKind, string> = { design: "Custom design", domain: "Custom domain" };

/** What the admin may do. The server enforces the same rules; this only decides which buttons show. */
export function actionsFor(status: RequestStatus) {
  const undecided = status === "received" || status === "reviewing" || status === "quoted";
  return {
    startReview: status === "received",
    quote: undecided,
    decline: undecided,
    startWork: status === "accepted" || status === "delivered",
    deliver: status === "in_progress",
    close: status === "accepted" || status === "in_progress" || status === "delivered",
  };
}

export const TEXT_MAX = 2000;

/** Declining always needs a reason. Closing needs one unless the work was delivered. */
export function reasonRequired(target: "declined" | "closed", from: RequestStatus): boolean {
  return target === "declined" || from !== "delivered";
}

export function reasonError(reason: string, required: boolean): string | null {
  const text = reason.trim();
  if (required && !text) return "Write a reason. The couple will see it.";
  if (text.length > TEXT_MAX) return `Keep it under ${TEXT_MAX} characters.`;
  return null;
}

/** Couples type these links, so only a real https address becomes clickable. */
export function isSafeLink(value: string): boolean {
  return value.startsWith("https://") && URL.canParse(value);
}

/** The offer can still be accepted on its last day. Dates are YYYY-MM-DD, so they compare as text. */
export function isQuoteExpired(quote: Pick<Quote, "validUntil">, today: string): boolean {
  return quote.validUntil !== "" && quote.validUntil < today;
}

const cents = (amount: number | null) => Math.round((amount ?? 0) * 100);

/** Collected minus direct cost. Null while neither is known, so an untouched request does not read as $0. */
export function resultOf(t: Pick<Tracking, "amountCollected" | "directCost">): number | null {
  if (t.amountCollected === null && t.directCost === null) return null;
  return (cents(t.amountCollected) - cents(t.directCost)) / 100;
}

const USD = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export const formatMoney = (amount: number | null) => (amount === null ? "—" : USD.format(amount));
