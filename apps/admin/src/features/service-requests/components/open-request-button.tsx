"use client";

import { Button } from "@mongkolka/ui/button";
import type { ServiceRequest } from "../data/schema";
import { useRequests } from "./requests-provider";

export function OpenRequestButton({ request }: { request: ServiceRequest }) {
  const { setOpenId } = useRequests();
  return (
    <Button
      variant="link"
      className="h-auto min-h-9 max-w-40 min-w-24 justify-start px-0 text-start whitespace-normal underline [overflow-wrap:anywhere] sm:max-w-48"
      onClick={() => setOpenId(request.id)}
    >
      {request.coupleName}
      <span className="sr-only">, open request</span>
    </Button>
  );
}
