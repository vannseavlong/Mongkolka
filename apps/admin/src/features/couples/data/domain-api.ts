import { api } from "@/lib/api";
import type { Couple } from "./schema";

/** `null` removes the domain. The server cleans up the input and returns what it stored. */
export async function setCoupleDomain(coupleId: string, domain: string | null): Promise<Couple> {
  const { couple } = await api.put<{ couple: Couple }>(`/admin/api/couples/${coupleId}/domain`, { domain });
  return couple;
}
