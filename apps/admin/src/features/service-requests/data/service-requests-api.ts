import { api } from "@/lib/api";
import { toServiceRequest, type Quote, type RequestStatus, type ServiceRequest, type ServiceRequestDto, type Tracking } from "./schema";

export const SERVICE_REQUESTS_KEY = "/admin/api/service-requests";

/** A status the admin can move a request to. `quoted` is reached by saving a quote, `accepted` only by the couple. */
export type AdminTargetStatus = Extract<RequestStatus, "reviewing" | "in_progress" | "delivered" | "closed" | "declined">;

const path = (id: string, name: string) => `${SERVICE_REQUESTS_KEY}/${encodeURIComponent(id)}/${name}`;
const one = ({ request }: { request: ServiceRequestDto }): ServiceRequest => toServiceRequest(request);

export async function listServiceRequests(): Promise<ServiceRequest[]> {
  const { requests } = await api.get<{ requests: ServiceRequestDto[] }>(SERVICE_REQUESTS_KEY);
  return requests.map(toServiceRequest);
}

export async function saveQuote(id: string, quote: Quote): Promise<ServiceRequest> {
  return one(
    await api.put(path(id, "quote"), {
      quote_amount: quote.amount,
      // An empty optional field is left out; JSON drops undefined.
      quote_annual_cost: quote.annualCost ?? undefined,
      quote_scope: quote.scope,
      quote_timeline: quote.timeline,
      quote_revisions: quote.revisions,
      quote_exclusions: quote.exclusions ?? undefined,
      quote_valid_until: quote.validUntil,
    }),
  );
}

export async function setStatus(id: string, status: AdminTargetStatus, reason?: string): Promise<ServiceRequest> {
  return one(await api.post(path(id, "status"), { status, reason }));
}

/** Sends only the given fields; null clears one. */
export async function saveTracking(id: string, changes: Partial<Tracking>): Promise<ServiceRequest> {
  return one(
    await api.patch(path(id, "tracking"), {
      admin_note: changes.adminNote,
      hours_spent: changes.hoursSpent,
      direct_cost: changes.directCost,
      amount_collected: changes.amountCollected,
    }),
  );
}
