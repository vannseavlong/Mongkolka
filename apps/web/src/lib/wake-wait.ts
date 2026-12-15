/**
 * Rules for waiting on the API while Render wakes it from idle (30 to 60 s on the free plan).
 * Pure, so the loader UI and the fetch hook share one set of numbers.
 */

/** Before this, the loader shows only the logo, so a warm server never flashes text. */
export const QUIET_MS = 3_000;
/** After this, stop retrying and offer "Try again". */
export const GIVE_UP_MS = 90_000;
/** The time-based bar never passes this until the data really arrives. */
export const PROGRESS_CAP = 90;

export type WaitStage = "quiet" | "loading" | "slow";

export function waitStage(elapsedMs: number): WaitStage {
  if (elapsedMs < QUIET_MS) return "quiet";
  if (elapsedMs < GIVE_UP_MS) return "loading";
  return "slow";
}

/**
 * Render can't report real progress, so the bar is timed: it eases toward PROGRESS_CAP and is
 * about two thirds of the way there after 20 s. Whole percent, 0 to PROGRESS_CAP.
 */
export function estimatedProgress(elapsedMs: number): number {
  if (!(elapsedMs > 0)) return 0;
  return Math.round(PROGRESS_CAP * (1 - Math.exp(-elapsedMs / 20_000)));
}

/**
 * Whether a failed request is worth repeating. `status` null means the request never got a
 * response (network error, or Render's proxy dropped it while the instance was booting).
 * 502/503/504 are what Render's edge returns while the instance is starting.
 */
export function isRetryable(status: number | null): boolean {
  return status === null || status === 502 || status === 503 || status === 504;
}

/** Wait before retry number `attempt` (1 = first retry): 1 s, 2 s, 4 s, then every 8 s. */
export function retryDelayMs(attempt: number): number {
  return Math.min(8_000, 1_000 * 2 ** Math.max(0, attempt - 1));
}

/** Whether another retry, after its delay, still starts before GIVE_UP_MS. */
export function canRetry(elapsedMs: number, attempt: number): boolean {
  return elapsedMs + retryDelayMs(attempt) < GIVE_UP_MS;
}

export type LoaderLanguage = "en" | "kh" | "both";

/**
 * Language of the loader. The site's own default language is only known once its data has
 * loaded, so without `?lang=` the loader shows Khmer and English together.
 */
export function loaderLanguage(queryLang: string | null | undefined): LoaderLanguage {
  return queryLang === "en" || queryLang === "kh" ? queryLang : "both";
}
