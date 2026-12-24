"use client";

import { useState, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@mongkolka/ui/button";
import { DatePicker } from "@mongkolka/ui/date-picker";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@mongkolka/ui/dialog";
import { Input } from "@mongkolka/ui/input";
import { Textarea } from "@mongkolka/ui/textarea";
import type { ServiceKind } from "../data/service-requests-api";
import { EMPTY_FORM, requestFormErrors, SUMMARY_MAX, type RequestFormValues } from "../lib/request-form";

interface RequestDialogProps {
  /** The kind being asked for, or null when closed. */
  kind: ServiceKind | null;
  today: string;
  busy: boolean;
  error: string | null;
  onClose: () => void;
  /** Resolves true when the request was sent, so the dialog can close. */
  onSubmit: (kind: ServiceKind, values: RequestFormValues) => Promise<boolean>;
}

const TEXT: Record<ServiceKind, { title: string; intro: string; summary: string; hint: string; example: string }> = {
  design: {
    title: "Ask for a custom design",
    intro: "Tell us what you have in mind. This costs nothing. We will send you a quote to read first.",
    summary: "What would you like us to make?",
    hint: "Colours, style, the feeling you want, or anything special.",
    example: "For example: a cover with a lotus pond in soft pink and gold.",
  },
  domain: {
    title: "Ask for your own domain name",
    intro: "This is the address guests type to open your website. Sending this costs nothing. We will send you a quote to read first.",
    summary: "Tell us a little about it",
    hint: "Say if you already own the name, or a second choice if it is taken.",
    example: "For example: we do not own this name yet. If it is taken, please try the .net one.",
  },
};

export function RequestDialog({ kind, onClose, ...props }: RequestDialogProps) {
  return (
    <Dialog open={kind !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-dvh overflow-y-auto sm:max-w-lg">
        {/* Remounted per open, so the form starts empty each time. */}
        {kind && <RequestForm kind={kind} onClose={onClose} {...props} />}
      </DialogContent>
    </Dialog>
  );
}

function RequestForm({ kind, today, busy, error, onClose, onSubmit }: RequestDialogProps & { kind: ServiceKind }) {
  const [values, setValues] = useState(EMPTY_FORM);
  const [tried, setTried] = useState(false);
  const text = TEXT[kind];
  const errors = tried ? requestFormErrors(kind, values, today) : {};
  const set = (field: keyof RequestFormValues) => (value: string) => setValues((v) => ({ ...v, [field]: value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTried(true);
    const problems = requestFormErrors(kind, values, today);
    const first = (["domain", "summary", "links", "neededBy"] as const).find((field) => problems[field]);
    if (first) {
      document.getElementById(`service-${first}`)?.focus();
      return;
    }
    if (busy) return;
    if (await onSubmit(kind, values)) onClose();
  }

  return (
    <form onSubmit={submit} noValidate className="flex min-w-0 flex-col gap-4">
      <DialogHeader>
        <DialogTitle>{text.title}</DialogTitle>
        <DialogDescription>{text.intro}</DialogDescription>
      </DialogHeader>

      {kind === "domain" && (
        <>
          <p className="rounded-lg border bg-muted/40 p-3 text-sm">
            A domain name is not a one-time purchase. It must be bought first, and then renewed every year to keep it. Your quote will show the cost for
            each year. Your free Mongkolka address keeps working either way.
          </p>
          <Field id="service-domain" label="The name you would like" hint="Write it like our-names.com" error={errors.domain}>
            {(aria) => (
              <Input {...aria} autoCapitalize="none" autoCorrect="off" spellCheck={false} inputMode="url" maxLength={300} value={values.domain} onChange={(e) => set("domain")(e.target.value)} placeholder="our-names.com" />
            )}
          </Field>
        </>
      )}

      <Field
        id="service-summary"
        label={text.summary}
        hint={text.hint}
        error={errors.summary}
        aside={`${values.summary.trim().length}/${SUMMARY_MAX}`}
      >
        {(aria) => <Textarea {...aria} rows={4} maxLength={SUMMARY_MAX + 100} value={values.summary} onChange={(e) => set("summary")(e.target.value)} placeholder={text.example} />}
      </Field>

      {kind === "design" && (
        <Field id="service-links" label="Links to things you like (optional)" hint="Up to 5 links, one on each line." error={errors.links}>
          {(aria) => <Textarea {...aria} rows={3} value={values.links} onChange={(e) => set("links")(e.target.value)} placeholder="https://" className="[overflow-wrap:anywhere]" />}
        </Field>
      )}

      <Field id="service-neededBy" label="When do you need it? (optional)" hint="We will tell you in the quote if we can make this date." error={errors.neededBy}>
        {(aria) => <DatePicker {...aria} value={values.neededBy} onChange={set("neededBy")} fromYear={Number(today.slice(0, 4))} toYear={Number(today.slice(0, 4)) + 5} />}
      </Field>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <DialogFooter className="gap-2 sm:space-x-0">
        <Button type="button" variant="outline" disabled={busy} onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={busy}>
          {busy && <Loader2 className="size-4 animate-spin" aria-hidden />} Send request
        </Button>
      </DialogFooter>
    </form>
  );
}

interface FieldAria {
  id: string;
  "aria-invalid": boolean;
  "aria-describedby": string;
}

function Field(props: { id: string; label: string; hint: string; error?: string; aside?: string; children: (aria: FieldAria) => ReactNode }) {
  const { id, label, hint, error, aside, children } = props;
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {children({ id, "aria-invalid": !!error, "aria-describedby": `${id}-hint` })}
      <p id={`${id}-hint`} className="flex justify-between gap-2 text-xs text-muted-foreground">
        <span className={error ? "text-destructive" : undefined}>{error ?? hint}</span>
        {aside && <span>{aside}</span>}
      </p>
    </div>
  );
}
