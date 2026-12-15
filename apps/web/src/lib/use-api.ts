"use client";

import { useEffect, useState } from "react";
import { API_URL } from "./api";
import { canRetry, isRetryable, retryDelayMs } from "./wake-wait";

export type ApiState<T> =
  | { status: "loading" }
  | { status: "ready"; data: T }
  | { status: "not-found" }
  | { status: "error" };

/**
 * Client-side GET against the public API. The web app is a static export, so every page that
 * shows live data loads it in the browser. Retries while the API wakes from idle (see wake-wait). `path` null means "not ready yet" (stays loading).
 */
export function useApi<T>(path: string | null): ApiState<T> {
  const [result, setResult] = useState<{ path: string; state: ApiState<T> } | null>(null);

  useEffect(() => {
    if (!path) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const startedAt = Date.now();
    const settle = (state: ApiState<T>) => !cancelled && setResult({ path, state });

    // A cold Render instance can take up to a minute: retry unreachable / starting responses
    // quietly with backoff until GIVE_UP_MS, then report an error.
    const attempt = (n: number) => {
      const retryOr = (fail: () => void) => {
        if (cancelled) return;
        if (canRetry(Date.now() - startedAt, n)) timer = setTimeout(() => attempt(n + 1), retryDelayMs(n));
        else fail();
      };
      fetch(`${API_URL}${path}`)
        .then(async (res) => {
          if (cancelled) return;
          if (res.status === 404) return settle({ status: "not-found" });
          if (!res.ok) return isRetryable(res.status) ? retryOr(() => settle({ status: "error" })) : settle({ status: "error" });
          // A 200 with a broken body won't get better by retrying.
          const data = await res.json().catch(() => undefined);
          settle(data === undefined ? { status: "error" } : { status: "ready", data: data as T });
        })
        .catch(() => retryOr(() => settle({ status: "error" })));
    };
    attempt(1);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [path]);

  return result && result.path === path ? result.state : { status: "loading" };
}
