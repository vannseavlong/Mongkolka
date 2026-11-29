import { parseTokens, type ThemeTokens } from "./theme-tokens.ts";

export type ThemeScope = "web" | "couple";

/**
 * Reads the admin's active theme. Returns `null` when none is active or it has no usable colours, and
 * throws on any other failure, so callers can tell "no theme" apart from "API unreachable".
 */
export async function fetchActiveTheme(apiUrl: string, scope: ThemeScope, init?: RequestInit): Promise<ThemeTokens | null> {
  const res = await fetch(`${apiUrl}/public/api/active-theme?app=${scope}`, init);
  if (res.status === 404) {
    // Only the API's own answer counts: a missing route or wrong base URL must not clear the cache.
    const body = (await res.json().catch(() => null)) as { error?: unknown } | null;
    if (body?.error === "No active theme") return null;
  }
  if (!res.ok) throw new Error(`Failed to fetch the active theme (${res.status})`);
  const body = (await res.json()) as { tokens?: unknown };
  return parseTokens(body.tokens);
}
