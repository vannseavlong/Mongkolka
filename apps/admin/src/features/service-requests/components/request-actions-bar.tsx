"use client";

import { Button } from "@mongkolka/ui/button";
import type { ServiceRequest } from "../data/schema";
import type { AdminTargetStatus } from "../data/service-requests-api";
import { actionsFor } from "../lib/request-rules";
import type { PanelView } from "./request-dialog";

/** Only what the current status allows. Actions that need more words open their form in the same dialog. */
export function RequestActionsBar({
  request,
  busy,
  onMove,
  onOpen,
}: {
  request: ServiceRequest;
  busy: boolean;
  onMove: (to: AdminTargetStatus) => void;
  onOpen: (view: PanelView) => void;
}) {
  const can = actionsFor(request.status);
  if (!Object.values(can).some(Boolean)) return null;

  return (
    <div className="flex flex-wrap gap-2">
      {can.quote && (
        <Button disabled={busy} onClick={() => onOpen("quote")}>
          {request.quote ? "Change quote" : "Write quote"}
        </Button>
      )}
      {can.startReview && (
        <Button variant="outline" disabled={busy} onClick={() => onMove("reviewing")}>
          Start review
        </Button>
      )}
      {can.startWork && (
        <Button
          variant={request.status === "delivered" ? "outline" : "default"}
          disabled={busy}
          onClick={() => onMove("in_progress")}
        >
          {request.status === "delivered" ? "Make more changes" : "Start work"}
        </Button>
      )}
      {can.deliver && (
        <Button disabled={busy} onClick={() => onMove("delivered")}>
          Mark as delivered
        </Button>
      )}
      {can.close && (
        <Button
          variant={request.status === "delivered" ? "default" : "outline"}
          disabled={busy}
          onClick={() => onOpen("close")}
        >
          Close request
        </Button>
      )}
      {can.decline && (
        <Button variant="outline" disabled={busy} onClick={() => onOpen("decline")}>
          Decline
        </Button>
      )}
    </div>
  );
}
