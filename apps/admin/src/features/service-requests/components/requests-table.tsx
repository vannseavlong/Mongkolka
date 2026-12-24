"use client";

import { Alert, AlertDescription, AlertTitle } from "@mongkolka/ui/alert";
import { Button } from "@mongkolka/ui/button";
import { DataTable } from "@mongkolka/ui/data-table";
import { Skeleton } from "@mongkolka/ui/skeleton";
import { STATUS_LABEL } from "../lib/request-rules";
import { useServiceRequests } from "../lib/use-service-requests";
import { LoadProblemAlert } from "./load-problem-alert";
import { RequestDialog } from "./request-dialog";
import { requestsColumns } from "./requests-columns";
import { RequestsProvider } from "./requests-provider";

const STATUS_OPTIONS = Object.entries(STATUS_LABEL).map(([value, label]) => ({ value, label }));

export function RequestsTable() {
  const { requests, loading, refreshing, problem, refresh, replace } = useServiceRequests();

  if (loading) {
    return (
      <div className="flex flex-col gap-3" aria-busy="true" aria-label="Loading requests">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    );
  }

  const retry = (
    // refresh() rejects when it fails again; the alert already shows why.
    <Button size="sm" variant="outline" className="mt-2" disabled={refreshing} onClick={() => void refresh().catch(() => undefined)}>
      {refreshing ? "Checking…" : "Try again"}
    </Button>
  );

  return (
    <RequestsProvider refresh={refresh} replace={replace}>
      {/* w-0 with min-w-full: a wide table scrolls inside its own box instead of widening the page. */}
      <div className="flex w-0 min-w-full flex-col gap-3">
        {problem && <LoadProblemAlert problem={problem} retry={retry} />}
        {!problem && requests.length === 0 && (
          <Alert>
            <AlertTitle>No custom requests yet</AlertTitle>
            <AlertDescription>When a couple asks for a custom design or domain, it shows up here.</AlertDescription>
          </Alert>
        )}
        {requests.length > 0 && (
          <DataTable
            columns={requestsColumns}
            data={requests}
            searchKey="coupleName"
            searchPlaceholder="Filter by couple…"
            filters={[{ columnId: "status", title: "Status", options: STATUS_OPTIONS }]}
          />
        )}
      </div>
      <RequestDialog requests={requests} />
    </RequestsProvider>
  );
}
