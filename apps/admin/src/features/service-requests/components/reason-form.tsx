"use client";

import { useState } from "react";
import { Button } from "@mongkolka/ui/button";
import { DialogFooter } from "@mongkolka/ui/dialog";
import { Textarea } from "@mongkolka/ui/textarea";
import { reasonError, TEXT_MAX } from "../lib/request-rules";
import { FormField } from "./form-field";

export function ReasonForm({
  title,
  description,
  submitLabel,
  required,
  busy,
  onCancel,
  onSubmit,
}: {
  title: string;
  description: string;
  submitLabel: string;
  required: boolean;
  busy: boolean;
  onCancel: () => void;
  onSubmit: (reason: string) => void;
}) {
  const [reason, setReason] = useState("");
  const [tried, setTried] = useState(false);

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        setTried(true);
        if (!busy && !reasonError(reason, required)) onSubmit(reason);
      }}
    >
      <div>
        <h3 className="font-medium">{title}</h3>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      <FormField
        id="request-reason"
        label={required ? "Reason" : "Reason (optional)"}
        hint="The couple sees this."
        error={tried ? reasonError(reason, required) : null}
      >
        {(field) => (
          <Textarea {...field} rows={4} maxLength={TEXT_MAX} value={reason} onChange={(e) => setReason(e.target.value)} />
        )}
      </FormField>
      <DialogFooter className="gap-2">
        <Button type="button" variant="outline" disabled={busy} onClick={onCancel}>
          Back
        </Button>
        <Button type="submit" disabled={busy}>
          {busy ? "Saving…" : submitLabel}
        </Button>
      </DialogFooter>
    </form>
  );
}
