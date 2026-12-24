import { Badge } from "@mongkolka/ui/badge";
import type { RequestStatus } from "../data/schema";
import { STATUS_LABEL } from "../lib/request-rules";

/** Filled: the admin has something to do. Soft: waiting for the couple or finished well. Outline: over. */
const VARIANT: Record<RequestStatus, "default" | "secondary" | "outline"> = {
  received: "default",
  reviewing: "default",
  quoted: "secondary",
  accepted: "default",
  in_progress: "default",
  delivered: "secondary",
  closed: "outline",
  declined: "outline",
};

export function StatusBadge({ status }: { status: RequestStatus }) {
  return <Badge variant={VARIANT[status]}>{STATUS_LABEL[status]}</Badge>;
}
