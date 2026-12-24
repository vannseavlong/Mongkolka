"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@mongkolka/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@mongkolka/ui/dialog";
import { Textarea } from "@mongkolka/ui/textarea";
import { REASON_MAX } from "../lib/request-form";

interface DeclineDialogProps {
  open: boolean;
  kind: "quote" | "request";
  busy: boolean;
  error: string | null;
  onClose: () => void;
  /** Resolves true when it was sent, so the dialog can close. */
  onSubmit: (reason: string) => Promise<boolean>;
}

const TEXT = {
  quote: { title: "Decline this quote?", action: "Decline quote" },
  request: { title: "Withdraw this request?", action: "Withdraw request" },
} as const;

export function DeclineDialog({ open, onClose, busy, ...props }: DeclineDialogProps) {
  // While it is being sent, closing would hide the result.
  const close = () => !busy && onClose();
  return (
    <Dialog open={open} onOpenChange={(next) => !next && close()}>
      <DialogContent className="max-h-dvh overflow-y-auto sm:max-w-md">
        {open && <DeclineBody busy={busy} onClose={close} {...props} />}
      </DialogContent>
    </Dialog>
  );
}

function DeclineBody({ kind, busy, error, onClose, onSubmit }: Omit<DeclineDialogProps, "open">) {
  const [reason, setReason] = useState("");
  const text = TEXT[kind];

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (await onSubmit(reason)) onClose();
  }

  return (
    <form onSubmit={submit} className="flex min-w-0 flex-col gap-4">
      <DialogHeader>
        <DialogTitle>{text.title}</DialogTitle>
        <DialogDescription>That is no problem, and it costs nothing. You can send a new request any time.</DialogDescription>
      </DialogHeader>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="service-decline-reason" className="text-sm font-medium">
          Would you like to tell us why? (optional)
        </label>
        <Textarea id="service-decline-reason" rows={3} maxLength={REASON_MAX} value={reason} onChange={(e) => setReason(e.target.value)} />
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <DialogFooter className="gap-2 sm:space-x-0">
        <Button type="button" variant="outline" disabled={busy} onClick={onClose}>
          Keep it
        </Button>
        <Button type="submit" variant="destructive" disabled={busy}>
          {busy && <Loader2 className="size-4 animate-spin" aria-hidden />} {text.action}
        </Button>
      </DialogFooter>
    </form>
  );
}
