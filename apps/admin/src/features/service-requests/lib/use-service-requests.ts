"use client";

import useSWR from "swr";
import { listServiceRequests, SERVICE_REQUESTS_KEY } from "../data/service-requests-api";
import type { ServiceRequest } from "../data/schema";
import { loadProblem } from "./load-state";

/** Every request, newest first. A few a month, so one read covers them all and the table filters locally. */
export function useServiceRequests() {
  const { data, error, isLoading, isValidating, mutate } = useSWR(SERVICE_REQUESTS_KEY, listServiceRequests, {
    // The couple can accept or decline at any time, so a page that is opened again is read again.
    revalidateOnMount: true,
    // A missing table does not fix itself; the page has a button instead.
    shouldRetryOnError: false,
  });

  return {
    requests: data ?? [],
    loading: isLoading,
    refreshing: isValidating,
    problem: loadProblem(error),
    refresh: () => mutate(),
    /** Shows the row the server just returned, without reading the whole list again. */
    replace: (next: ServiceRequest) =>
      mutate((rows) => rows?.map((row) => (row.id === next.id ? next : row)), { revalidate: false }),
  };
}
