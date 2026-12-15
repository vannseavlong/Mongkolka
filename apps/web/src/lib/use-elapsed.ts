"use client";

import { useEffect, useState } from "react";

/** Milliseconds since the calling component mounted, updated every `stepMs`. */
export function useElapsed(stepMs = 500): number {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    const startedAt = Date.now();
    const id = setInterval(() => setElapsed(Date.now() - startedAt), stepMs);
    return () => clearInterval(id);
  }, [stepMs]);
  return elapsed;
}
