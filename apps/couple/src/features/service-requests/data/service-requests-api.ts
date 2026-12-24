import { api } from "@/lib/api";

/** Data layer: raw API shapes and the one mapping to the model the screen uses. */
export const SERVICE_REQUESTS_KEY = "/couple/api/service-requests";

export type ServiceKind = "design" | "domain";

export type ServiceStatus = "received" | "reviewing" | "quoted" | "accepted" | "in_progress" | "delivered" | "closed" | "declined";

export interface ServiceRequestDto {
  request_id: string;
  kind: ServiceKind;
  summary: string;
  reference_links: string[];
  desired_domain: string | null;
  needed_by: string | null;
  status: ServiceStatus;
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
}

export interface Quote {
  /** The API's own `quoted_at` text, sent back unchanged so it can tell which quote the couple read. */
  version: string;
  amount: number | null;
  annualCost: number | null;
  scope: string | null;
  timeline: string | null;
  revisions: number | null;
  exclusions: string | null;
  /** "YYYY-MM-DD", the last day it can be accepted. */
  validUntil: string | null;
}

export interface ServiceRequest {
  id: string;
  kind: ServiceKind;
  summary: string;
  links: string[];
  domain: string | null;
  /** "YYYY-MM-DD" */
  neededBy: string | null;
  status: ServiceStatus;
  requestedAt: Date | null;
  quote: Quote | null;
  closedReason: string | null;
  closedBy: "couple" | "admin" | null;
}

export interface NewServiceRequest {
  kind: ServiceKind;
  summary: string;
  links: string[];
  domain: string | null;
  neededBy: string | null;
}

/** An unreadable date becomes null rather than an Invalid Date that prints "NaN". */
function toDate(value: string | null): Date | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function toServiceRequest(dto: ServiceRequestDto): ServiceRequest {
  return {
    id: dto.request_id,
    kind: dto.kind,
    summary: dto.summary,
    links: dto.reference_links ?? [],
    domain: dto.desired_domain || null,
    neededBy: dto.needed_by || null,
    status: dto.status,
    requestedAt: toDate(dto.requested_at),
    quote: dto.quoted_at
      ? {
          version: dto.quoted_at,
          amount: dto.quote_amount,
          annualCost: dto.quote_annual_cost,
          scope: dto.quote_scope || null,
          timeline: dto.quote_timeline || null,
          revisions: dto.quote_revisions,
          exclusions: dto.quote_exclusions || null,
          validUntil: dto.quote_valid_until || null,
        }
      : null,
    closedReason: dto.closed_reason || null,
    closedBy: dto.closed_by,
  };
}

/** Optional fields are left out when empty, as the API expects. */
export function toCreateBody(input: NewServiceRequest) {
  return {
    kind: input.kind,
    summary: input.summary,
    ...(input.links.length > 0 && { reference_links: input.links }),
    ...(input.domain && { desired_domain: input.domain }),
    ...(input.neededBy && { needed_by: input.neededBy }),
  };
}

export async function fetchServiceRequests(): Promise<ServiceRequest[]> {
  return (await api.get<{ requests: ServiceRequestDto[] }>(SERVICE_REQUESTS_KEY)).requests.map(toServiceRequest);
}

export async function createServiceRequest(input: NewServiceRequest): Promise<void> {
  await api.post(SERVICE_REQUESTS_KEY, toCreateBody(input));
}

/** `quoteVersion` is the quote the couple read. The API refuses if it has changed since. */
export async function acceptQuote(requestId: string, quoteVersion: string): Promise<void> {
  await api.post(`${SERVICE_REQUESTS_KEY}/${encodeURIComponent(requestId)}/accept`, { quoted_at: quoteVersion });
}

export async function declineRequest(requestId: string, reason: string): Promise<void> {
  await api.post(`${SERVICE_REQUESTS_KEY}/${encodeURIComponent(requestId)}/decline`, reason ? { reason } : {});
}
