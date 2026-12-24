import type { Tracking } from "../data/schema";
import { MONEY_MAX, parseNumber } from "./number-field";
import { TEXT_MAX } from "./request-rules";

/** The tracking fields as typed. */
export type TrackingDraft = Record<keyof Tracking, string>;

export const HOURS_MAX = 10_000;

export function toTrackingDraft(t: Tracking): TrackingDraft {
  return {
    adminNote: t.adminNote ?? "",
    hoursSpent: t.hoursSpent === null ? "" : String(t.hoursSpent),
    directCost: t.directCost === null ? "" : String(t.directCost),
    amountCollected: t.amountCollected === null ? "" : String(t.amountCollected),
  };
}

/** What was typed, its errors, and only the fields that differ from what is saved. */
export function checkTracking(draft: TrackingDraft, saved: Tracking) {
  const hours = parseNumber(draft.hoursSpent, HOURS_MAX);
  const cost = parseNumber(draft.directCost, MONEY_MAX);
  const collected = parseNumber(draft.amountCollected, MONEY_MAX);
  const note = draft.adminNote.trim();

  const errors: Partial<Record<keyof Tracking, string>> = {};
  if (hours.error) errors.hoursSpent = hours.error;
  if (cost.error) errors.directCost = cost.error;
  if (collected.error) errors.amountCollected = collected.error;
  if (note.length > TEXT_MAX) errors.adminNote = `Keep it under ${TEXT_MAX} characters.`;

  const values: Tracking = {
    adminNote: note || null,
    hoursSpent: hours.value,
    directCost: cost.value,
    amountCollected: collected.value,
  };
  const changes: Partial<Tracking> = {};
  if (values.adminNote !== saved.adminNote) changes.adminNote = values.adminNote;
  if (values.hoursSpent !== saved.hoursSpent) changes.hoursSpent = values.hoursSpent;
  if (values.directCost !== saved.directCost) changes.directCost = values.directCost;
  if (values.amountCollected !== saved.amountCollected) changes.amountCollected = values.amountCollected;

  const valid = Object.keys(errors).length === 0;
  return { values, errors, changes, valid, canSave: valid && Object.keys(changes).length > 0 };
}
