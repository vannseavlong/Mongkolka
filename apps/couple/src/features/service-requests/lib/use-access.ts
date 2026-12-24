"use client";

import { useIsAssisting } from "@/features/assist/lib/use-assist-session";
import type { CoupleMember } from "@/features/profile/data/schema";
import { decodeSessionUser, getToken } from "@/lib/auth";
import { useApiQuery } from "@/lib/use-api-query";
import { accessOf, type Access } from "./access";

export function useAccess(): Access {
  const assisting = useIsAssisting();
  const { data, error } = useApiQuery<{ members: CoupleMember[] }>(assisting ? null : "/couple/api/members");
  const token = getToken();
  return accessOf({
    assisting,
    userId: token ? (decodeSessionUser(token)?.user_id ?? null) : null,
    members: data?.members ?? null,
    membersFailed: error !== null,
  });
}
