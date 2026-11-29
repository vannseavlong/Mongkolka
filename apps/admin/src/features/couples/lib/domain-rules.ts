import type { Couple } from "../data/schema";

/** A custom domain only shows a site that the public lookup serves: active and published. */
export function isSiteLive(couple: Pick<Couple, "status" | "website_status">): boolean {
  return couple.status === "active" && couple.website_status === "published";
}

/** Save is offered only for non-empty input that differs from what is stored. */
export function canSaveDomain(input: string, stored: string | null): boolean {
  const value = input.trim();
  return value !== "" && value !== (stored ?? "");
}
