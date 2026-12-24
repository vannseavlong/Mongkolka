import { Alert, AlertDescription, AlertTitle } from "@mongkolka/ui/alert";
import type { LoadProblem } from "../lib/load-state";

export function LoadProblemAlert({ problem, retry }: { problem: LoadProblem; retry: React.ReactNode }) {
  if (problem.kind === "not_ready") {
    return (
      <Alert>
        <AlertTitle className="line-clamp-none">One setup step is left</AlertTitle>
        <AlertDescription>
          <p>
            The service_requests table is not in the admin sheet yet. Run this from <code>apps/api</code>, then try again:
          </p>
          <code className="mt-1 rounded bg-muted px-2 py-1 text-foreground [overflow-wrap:anywhere]">
            npx lsdb sync --table service_requests
          </code>
          {retry}
        </AlertDescription>
      </Alert>
    );
  }

  const forbidden = problem.kind === "forbidden";
  return (
    <Alert variant="destructive">
      <AlertTitle className="line-clamp-none">
        {forbidden ? "You cannot see custom requests" : "Could not load custom requests"}
      </AlertTitle>
      <AlertDescription>
        <p>{problem.message}</p>
        {forbidden ? <p>Ask another admin to check your account.</p> : retry}
      </AlertDescription>
    </Alert>
  );
}
