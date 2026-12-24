"use client";

import { useState } from "react";
import { toast } from "sonner";
import { ApiError } from "@/lib/api";
import type { Quote, ServiceRequest, Tracking } from "../data/schema";
import { saveQuote, saveTracking, setStatus, type AdminTargetStatus } from "../data/service-requests-api";

const DONE: Record<AdminTargetStatus, string> = {
  reviewing: "Review started",
  in_progress: "Work started",
  delivered: "Marked as delivered",
  closed: "Request closed",
  declined: "Request declined",
};

/** The admin actions, one in flight at a time. Each resolves true when it worked. */
export function useRequestActions(list: {
  refresh: () => Promise<unknown>;
  replace: (next: ServiceRequest) => Promise<unknown>;
}) {
  const [busy, setBusy] = useState(false);

  async function run(work: () => Promise<ServiceRequest>, done: string): Promise<boolean> {
    setBusy(true);
    try {
      await list.replace(await work());
      toast.success(done);
      return true;
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "That did not work. Check your connection and try again.");
      // A conflict means the request changed under us.
      await list.refresh().catch(() => undefined);
      return false;
    } finally {
      setBusy(false);
    }
  }

  return {
    busy,
    quote: (id: string, quote: Quote) => run(() => saveQuote(id, quote), "Quote saved. The couple can see it now."),
    move: (id: string, status: AdminTargetStatus, reason?: string) =>
      run(() => setStatus(id, status, reason?.trim() || undefined), DONE[status]),
    track: (id: string, changes: Partial<Tracking>) => run(() => saveTracking(id, changes), "Record saved"),
  };
}

export type RequestActions = ReturnType<typeof useRequestActions>;
