"use client";

import { Button } from "@mongkolka/ui/button";
import { Input } from "@mongkolka/ui/input";
import { Textarea } from "@mongkolka/ui/textarea";
import type { Tracking } from "../data/schema";
import { formatMoney, resultOf, TEXT_MAX } from "../lib/request-rules";
import { checkTracking, toTrackingDraft, type TrackingDraft } from "../lib/tracking-form";
import { Section } from "./facts";
import { FormField } from "./form-field";

export function TrackingForm({
  saved,
  typed,
  busy,
  onType,
  onSave,
}: {
  saved: Tracking;
  /** Only the fields touched so far, so the others follow the saved values. */
  typed: Partial<TrackingDraft>;
  busy: boolean;
  onType: (typed: Partial<TrackingDraft>) => void;
  onSave: (changes: Partial<Tracking>) => void;
}) {
  const draft = { ...toTrackingDraft(saved), ...typed };
  const { values, errors, changes, valid, canSave } = checkTracking(draft, saved);
  const set = (field: keyof TrackingDraft) => (value: string) => onType({ ...typed, [field]: value });

  return (
    <Section title="Our record">
      <p className="-mt-2 text-sm text-muted-foreground">Only admins see this.</p>
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (!busy && canSave) onSave(changes);
        }}
      >
        <div className="grid gap-4 sm:grid-cols-3">
          <FormField id="track-hours" label="Hours spent" error={errors.hoursSpent}>
            {(field) => (
              <Input {...field} inputMode="decimal" value={draft.hoursSpent} onChange={(e) => set("hoursSpent")(e.target.value)} />
            )}
          </FormField>
          <FormField id="track-cost" label="Direct cost (USD)" error={errors.directCost}>
            {(field) => (
              <Input {...field} inputMode="decimal" value={draft.directCost} onChange={(e) => set("directCost")(e.target.value)} />
            )}
          </FormField>
          <FormField id="track-collected" label="Collected (USD)" error={errors.amountCollected}>
            {(field) => (
              <Input {...field} inputMode="decimal" value={draft.amountCollected} onChange={(e) => set("amountCollected")(e.target.value)} />
            )}
          </FormField>
        </div>
        <p className="text-sm">
          Result: <strong className="font-medium">{formatMoney(valid ? resultOf(values) : null)}</strong>{" "}
          <span className="text-muted-foreground">(collected minus direct cost)</span>
        </p>
        <FormField id="track-note" label="Note" error={errors.adminNote}>
          {(field) => (
            <Textarea {...field} rows={2} maxLength={TEXT_MAX} value={draft.adminNote} onChange={(e) => set("adminNote")(e.target.value)} />
          )}
        </FormField>
        <Button type="submit" variant="outline" className="self-start" disabled={busy || !canSave}>
          Save record
        </Button>
      </form>
    </Section>
  );
}
