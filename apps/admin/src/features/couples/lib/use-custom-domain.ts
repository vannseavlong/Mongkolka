"use client";

import { useState } from "react";
import { toast } from "sonner";
import { mutate } from "swr";
import { ApiError } from "@/lib/api";
import { setCoupleDomain } from "../data/domain-api";
import type { Couple } from "../data/schema";
import { canSaveDomain } from "./domain-rules";

export function useCustomDomain(couple: Couple) {
  const [stored, setStored] = useState(couple.custom_domain);
  const [input, setInput] = useState(couple.custom_domain ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmingRemove, setConfirmingRemove] = useState(false);

  async function submit(domain: string | null) {
    setSaving(true);
    setError(null);
    try {
      const saved = (await setCoupleDomain(couple.couple_id, domain)).custom_domain;
      setStored(saved);
      setInput(saved ?? "");
      toast.success(saved ? "Domain saved" : "Domain removed");
      mutate("/admin/api/couples");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't save the domain");
    } finally {
      setSaving(false);
      setConfirmingRemove(false);
    }
  }

  return {
    stored,
    input,
    error,
    saving,
    canSave: !saving && canSaveDomain(input, stored),
    change: (value: string) => {
      setInput(value);
      setError(null);
      setConfirmingRemove(false);
    },
    save: () => submit(input),
    confirmingRemove,
    /** The first call only asks for confirmation: removing takes a live domain offline. */
    remove: () => (confirmingRemove ? submit(null) : setConfirmingRemove(true)),
  };
}
