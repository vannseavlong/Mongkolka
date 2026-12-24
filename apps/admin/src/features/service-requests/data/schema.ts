export type RequestKind = "design" | "domain";

export type RequestStatus =
  | "received"
  | "reviewing"
  | "quoted"
  | "accepted"
  | "in_progress"
  | "delivered"
  | "closed"
  | "declined";

/** One request as GET /admin/api/service-requests sends it. Money is USD. */
export interface ServiceRequestDto {
  request_id: string;
  couple_id: string;
  couple_name: string | null;
  couple_slug: string | null;
  requested_by: string;
  kind: RequestKind;
  summary: string;
  reference_links: string[];
  desired_domain: string | null;
  needed_by: string | null;
  status: RequestStatus;
  requested_at: string;
  quote_amount: number | null;
  quote_annual_cost: number | null;
  quote_scope: string | null;
  quote_timeline: string | null;
  quote_revisions: number | null;
  quote_exclusions: string | null;
  quote_valid_until: string | null;
  quoted_at: string | null;
  decided_at: string | null;
  closed_reason: string | null;
  closed_by: "couple" | "admin" | null;
  admin_note: string | null;
  hours_spent: number | null;
  direct_cost: number | null;
  amount_collected: number | null;
}

export interface Quote {
  amount: number;
  annualCost: number | null;
  scope: string;
  timeline: string;
  revisions: number;
  exclusions: string | null;
  validUntil: string;
}

export interface Tracking {
  adminNote: string | null;
  hoursSpent: number | null;
  directCost: number | null;
  amountCollected: number | null;
}

export interface ServiceRequest {
  id: string;
  coupleName: string;
  coupleSlug: string | null;
  kind: RequestKind;
  summary: string;
  referenceLinks: string[];
  desiredDomain: string | null;
  neededBy: string | null;
  status: RequestStatus;
  requestedAt: string;
  /** Null until the first quote is saved. */
  quote: Quote | null;
  quotedAt: string | null;
  decidedAt: string | null;
  closedReason: string | null;
  closedBy: "couple" | "admin" | null;
  tracking: Tracking;
}

function toQuote(dto: ServiceRequestDto): Quote | null {
  if (dto.quote_amount === null || !dto.quoted_at) return null;
  return {
    amount: dto.quote_amount,
    annualCost: dto.quote_annual_cost,
    scope: dto.quote_scope ?? "",
    timeline: dto.quote_timeline ?? "",
    revisions: dto.quote_revisions ?? 0,
    exclusions: dto.quote_exclusions,
    validUntil: dto.quote_valid_until ?? "",
  };
}

export function toServiceRequest(dto: ServiceRequestDto): ServiceRequest {
  return {
    id: dto.request_id,
    coupleName: dto.couple_name || "Unnamed couple",
    coupleSlug: dto.couple_slug,
    kind: dto.kind,
    summary: dto.summary,
    referenceLinks: dto.reference_links,
    desiredDomain: dto.desired_domain,
    neededBy: dto.needed_by,
    status: dto.status,
    requestedAt: dto.requested_at,
    quote: toQuote(dto),
    quotedAt: dto.quoted_at,
    decidedAt: dto.decided_at,
    closedReason: dto.closed_reason,
    closedBy: dto.closed_by,
    tracking: {
      adminNote: dto.admin_note,
      hoursSpent: dto.hours_spent,
      directCost: dto.direct_cost,
      amountCollected: dto.amount_collected,
    },
  };
}
