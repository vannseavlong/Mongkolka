"use client";

import { useState } from "react";
import { Button } from "@mongkolka/ui/button";
import { DatePicker } from "@mongkolka/ui/date-picker";
import { DialogFooter } from "@mongkolka/ui/dialog";
import { Input } from "@mongkolka/ui/input";
import { Textarea } from "@mongkolka/ui/textarea";
import type { Quote, RequestKind } from "../data/schema";
import { checkQuote, REVISIONS_MAX, toQuoteDraft, type QuoteDraft } from "../lib/quote-form";
import { TEXT_MAX } from "../lib/request-rules";
import { FormField } from "./form-field";

export function QuoteForm({
  kind,
  quote,
  today,
  busy,
  onCancel,
  onSave,
}: {
  kind: RequestKind;
  quote: Quote | null;
  today: string;
  busy: boolean;
  onCancel: () => void;
  onSave: (quote: Quote) => void;
}) {
  const [draft, setDraft] = useState(() => toQuoteDraft(quote));
  const [tried, setTried] = useState(false);
  const checked = checkQuote(draft, kind, today);
  const errors = tried ? checked.errors : {};
  const set = (field: keyof QuoteDraft) => (value: string) => setDraft((old) => ({ ...old, [field]: value }));
  const thisYear = Number(today.slice(0, 4));

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        setTried(true);
        if (!busy && checked.quote) onSave(checked.quote);
      }}
    >
      <div>
        <h3 className="font-medium">{quote ? "Change quote" : "Write quote"}</h3>
        <p className="text-sm text-muted-foreground">
          The couple sees all of this. It is an offer only: you agree on payment with them directly.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="quote-amount" label="Price (USD)" error={errors.amount}>
          {(field) => (
            <Input {...field} inputMode="decimal" value={draft.amount} onChange={(e) => set("amount")(e.target.value)} />
          )}
        </FormField>
        {kind === "domain" && (
          <FormField id="quote-annual" label="Yearly cost (USD)" hint="To keep the domain each year." error={errors.annualCost}>
            {(field) => (
              <Input {...field} inputMode="decimal" value={draft.annualCost} onChange={(e) => set("annualCost")(e.target.value)} />
            )}
          </FormField>
        )}
        <FormField id="quote-scope" label="What is included" error={errors.scope} wide>
          {(field) => (
            <Textarea {...field} rows={4} maxLength={TEXT_MAX} value={draft.scope} onChange={(e) => set("scope")(e.target.value)} />
          )}
        </FormField>
        <FormField id="quote-exclusions" label="What is not included (optional)" error={errors.exclusions} wide>
          {(field) => (
            <Textarea {...field} rows={2} maxLength={TEXT_MAX} value={draft.exclusions} onChange={(e) => set("exclusions")(e.target.value)} />
          )}
        </FormField>
        <FormField id="quote-timeline" label="When it will be ready" hint="For example: 5 working days after you accept." error={errors.timeline} wide>
          {(field) => <Input {...field} maxLength={TEXT_MAX} value={draft.timeline} onChange={(e) => set("timeline")(e.target.value)} />}
        </FormField>
        <FormField id="quote-revisions" label="Rounds of changes" hint={`0 to ${REVISIONS_MAX}.`} error={errors.revisions}>
          {(field) => (
            <Input {...field} inputMode="numeric" value={draft.revisions} onChange={(e) => set("revisions")(e.target.value)} />
          )}
        </FormField>
        <FormField id="quote-valid" label="Can be accepted until" error={errors.validUntil}>
          {(field) => (
            <DatePicker
              {...field}
              value={draft.validUntil}
              onChange={set("validUntil")}
              clearable={false}
              fromYear={thisYear}
              toYear={thisYear + 2}
            />
          )}
        </FormField>
      </div>
      <DialogFooter className="gap-2">
        <Button type="button" variant="outline" disabled={busy} onClick={onCancel}>
          Back
        </Button>
        <Button type="submit" disabled={busy}>
          {busy ? "Saving…" : "Save quote"}
        </Button>
      </DialogFooter>
    </form>
  );
}
