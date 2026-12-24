import { ApiError } from "@/lib/api";

export type LoadProblem = { kind: "not_ready" } | { kind: "forbidden" | "failed"; message: string };

export function loadProblem(error: unknown): LoadProblem | null {
  if (!error) return null;
  if (!(error instanceof ApiError)) return { kind: "failed", message: "Check your connection and try again." };
  if (error.status === 503 && error.code === "not_ready") return { kind: "not_ready" };
  return { kind: error.status === 403 ? "forbidden" : "failed", message: error.message };
}
