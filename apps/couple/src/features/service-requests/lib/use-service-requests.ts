"use client";

import { useCallback, useRef, useState } from "react";
import useSWR from "swr";
import { ApiError } from "@/lib/api";
import {
  acceptQuote,
  createServiceRequest,
  declineRequest,
  fetchServiceRequests,
  SERVICE_REQUESTS_KEY,
  type ServiceKind,
} from "../data/service-requests-api";
import { actionMessage, isNotReady, type ActionKind, type Failure } from "./request-errors";
import { toNewRequest, type RequestFormValues } from "./request-form";

const toFailure = (err: unknown): Failure =>
  err instanceof ApiError ? { status: err.status, code: err.code, message: err.message } : { status: null };

/** `target` is the request acted on, or null for a new one, so the message shows in the right place. */
interface Action {
  kind: ActionKind;
  target: string | null;
}

/** Logic layer: loads the couple's requests and runs create, accept and decline. No markup here. */
export function useServiceRequests() {
  // Read again each time the page is shown: a quote may have arrived since. The dashboard's defaults would keep
  // showing the first answer until a full reload.
  const { data, error, isLoading, mutate } = useSWR(SERVICE_REQUESTS_KEY, fetchServiceRequests, { revalidateOnMount: true });
  const [busy, setBusy] = useState<Action | null>(null);
  const [failed, setFailed] = useState<(Action & { message: string }) | null>(null);
  // State is read after render, so two quick calls could both pass a `busy` check; a ref closes that gap.
  const inFlight = useRef(false);

  const run = useCallback(
    async (action: Action, send: () => Promise<void>) => {
      if (inFlight.current) return false;
      inFlight.current = true;
      setBusy(action);
      setFailed(null);
      try {
        await send();
        await mutate(); // status and permissions come from the server, so reload instead of patching
        return true;
      } catch (err) {
        // The quote or the request may have changed behind the couple's back: show the real state with the message.
        await mutate();
        setFailed({ ...action, message: actionMessage(action.kind, toFailure(err)) });
        return false;
      } finally {
        inFlight.current = false;
        setBusy(null);
      }
    },
    [mutate],
  );

  const failure = error ? toFailure(error) : null;

  return {
    requests: data ?? null,
    loading: isLoading,
    notReady: failure !== null && isNotReady(failure),
    forbidden: failure?.status === 403,
    loadError: failure ? (failure.status === null ? "Check your internet connection and try again." : "Something went wrong on our side. Please try again in a moment.") : null,
    busy,
    failed,
    clearFailed: () => setFailed(null),
    reload: () => mutate(),
    create: (kind: ServiceKind, values: RequestFormValues) => run({ kind: "create", target: null }, () => createServiceRequest(toNewRequest(kind, values))),
    accept: (requestId: string, quoteVersion: string) => run({ kind: "accept", target: requestId }, () => acceptQuote(requestId, quoteVersion)),
    decline: (requestId: string, reason: string) => run({ kind: "decline", target: requestId }, () => declineRequest(requestId, reason.trim())),
  };
}
