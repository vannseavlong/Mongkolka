import type { Quote, RequestKind } from "../data/schema";
import { MONEY_MAX, parseNumber } from "./number-field";
import { TEXT_MAX } from "./request-rules";

/** The quote as typed. */
export interface QuoteDraft {
  amount: string;
  annualCost: string;
  scope: string;
  timeline: string;
  revisions: string;
  exclusions: string;
  validUntil: string;
}

export type QuoteErrors = Partial<Record<keyof QuoteDraft, string>>;

export const REVISIONS_MAX = 20;

export function toQuoteDraft(quote: Quote | null): QuoteDraft {
  return {
    amount: quote ? String(quote.amount) : "",
    annualCost: quote?.annualCost != null ? String(quote.annualCost) : "",
    scope: quote?.scope ?? "",
    timeline: quote?.timeline ?? "",
    revisions: quote ? String(quote.revisions) : "",
    exclusions: quote?.exclusions ?? "",
    validUntil: quote?.validUntil ?? "",
  };
}

function textError(text: string, missing: string | null): string | undefined {
  const length = text.trim().length;
  if (missing && length === 0) return missing;
  return length > TEXT_MAX ? `Keep it under ${TEXT_MAX} characters.` : undefined;
}

function dateError(value: string, today: string): string | undefined {
  if (!value) return "Pick the last day the couple can accept.";
  return value < today ? "Pick today or a later day." : undefined;
}

/** `quote` is set only when there are no errors. `today` is YYYY-MM-DD. */
export function checkQuote(draft: QuoteDraft, kind: RequestKind, today: string): { quote: Quote | null; errors: QuoteErrors } {
  const amount = parseNumber(draft.amount, MONEY_MAX);
  // Only a domain has a yearly cost, and the couple must know it before accepting.
  const annual = kind === "domain" ? parseNumber(draft.annualCost, MONEY_MAX) : null;
  const revisions = parseNumber(draft.revisions, REVISIONS_MAX, 0);

  const found: QuoteErrors = {
    amount: amount.error ?? (amount.value === null ? "Enter the price." : undefined),
    annualCost: annual ? (annual.error ?? (annual.value === null ? "Enter the yearly cost of the domain." : undefined)) : undefined,
    scope: textError(draft.scope, "Say what is included."),
    timeline: textError(draft.timeline, "Say when it will be ready."),
    revisions: revisions.error ?? (revisions.value === null ? "Enter how many rounds of changes. 0 is fine." : undefined),
    exclusions: textError(draft.exclusions, null),
    validUntil: dateError(draft.validUntil, today),
  };
  const errors = Object.fromEntries(Object.entries(found).filter(([, message]) => message)) as QuoteErrors;
  if (Object.keys(errors).length > 0 || amount.value === null || revisions.value === null) return { quote: null, errors };

  return {
    errors,
    quote: {
      amount: amount.value,
      annualCost: annual?.value ?? null,
      scope: draft.scope.trim(),
      timeline: draft.timeline.trim(),
      revisions: revisions.value,
      exclusions: draft.exclusions.trim() || null,
      validUntil: draft.validUntil,
    },
  };
}
