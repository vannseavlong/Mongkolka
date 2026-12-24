"use client";

import { Skeleton } from "@mongkolka/ui/skeleton";
import type { ServiceRequest } from "../data/service-requests-api";
import type { useServiceRequests } from "../lib/use-service-requests";
import { RequestCard } from "./request-card";

export function RequestListSkeleton() {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading your requests">
      <Skeleton className="h-6 w-40" />
      <Skeleton className="h-36 w-full rounded-xl" />
    </div>
  );
}

interface RequestListProps extends Pick<ReturnType<typeof useServiceRequests>, "busy" | "failed" | "accept" | "decline"> {
  requests: ServiceRequest[];
  today: string;
  readOnly: boolean;
}

export function RequestList({ requests, today, readOnly, busy, failed, accept, decline }: RequestListProps) {
  if (requests.length === 0) {
    return (
      <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
        No requests yet. Your requests and our quotes will show here.
      </p>
    );
  }
  return (
    <ul className="flex flex-col gap-4">
      {requests.map((request) => (
        <li key={request.id}>
          <RequestCard
            request={request}
            today={today}
            readOnly={readOnly}
            busy={busy?.target === request.id && busy.kind !== "create" ? busy.kind : null}
            locked={busy !== null}
            error={failed?.target === request.id ? failed.message : null}
            onAccept={(version) => accept(request.id, version)}
            onDecline={(reason) => decline(request.id, reason)}
          />
        </li>
      ))}
    </ul>
  );
}
