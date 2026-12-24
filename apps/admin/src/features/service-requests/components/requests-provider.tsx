"use client";

import { createContext, useContext, useState } from "react";
import type { ServiceRequest } from "../data/schema";
import { useRequestActions, type RequestActions } from "../lib/use-request-actions";

type RequestsContextValue = {
  actions: RequestActions;
  openId: string | null;
  setOpenId: (id: string | null) => void;
};

const RequestsContext = createContext<RequestsContextValue | null>(null);

/** Shared by the rows and the detail dialog, which lives outside the table so a refresh cannot close it. */
export function RequestsProvider({
  refresh,
  replace,
  children,
}: {
  refresh: () => Promise<unknown>;
  replace: (next: ServiceRequest) => Promise<unknown>;
  children: React.ReactNode;
}) {
  const actions = useRequestActions({ refresh, replace });
  const [openId, setOpenId] = useState<string | null>(null);
  return <RequestsContext value={{ actions, openId, setOpenId }}>{children}</RequestsContext>;
}

export function useRequests() {
  const context = useContext(RequestsContext);
  if (!context) throw new Error("useRequests must be used within <RequestsProvider>");
  return context;
}
