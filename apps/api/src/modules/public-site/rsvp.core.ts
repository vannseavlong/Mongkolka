import { randomUUID } from "node:crypto";
import { KeyedLock } from "../../utils/keyed-lock.js";

/** Rules for a guest's RSVP. Kept free of database imports so they can be tested with an in-memory guest list. */

/**
 * Longer than any form allows (they stop at 80 and 500, then add a "Guests: N" line; some have no limit at all). What
 * goes over is cut, not refused: a guest who is told "failed" does not know the text was too long and is lost.
 */
export const RSVP_LIMITS = { name: 200, message: 2000 } as const;
const RSVP_PREFIX = "RSVP: ";
/** The party size the invitation forms add after the guest's own words. */
const PARTY_SIZE = /(?:^|\s)Guests: \d{1,3}$/;

export interface RsvpSubmissionInput {
  name: string;
  attending: boolean;
  plusOne: boolean;
  message?: string;
}

export interface RsvpModel {
  listGuests(actorSheetId: string): Promise<Array<Record<string, unknown>>>;
  createGuest(actorSheetId: string, data: Record<string, unknown>): Promise<unknown>;
  updateGuest(actorSheetId: string, guestId: string, data: Record<string, unknown>): Promise<unknown>;
}

export function parseRsvp(body: unknown): { ok: true; input: RsvpSubmissionInput } | { ok: false; error: string } {
  const { name, attending, plusOne, message } = (body ?? {}) as Record<string, unknown>;
  const cleanName = typeof name === "string" ? name.trim().slice(0, RSVP_LIMITS.name).trimEnd() : "";
  if (!cleanName || typeof attending !== "boolean") return { ok: false, error: "name and attending are required" };
  const cleanMessage = typeof message === "string" ? shorten(message.trim()) : "";
  return { ok: true, input: { name: cleanName, attending, plusOne: Boolean(plusOne), message: cleanMessage || undefined } };
}

/** Cuts a very long message but keeps the party size at its end: the couple plans seats with it. */
function shorten(message: string): string {
  if (message.length <= RSVP_LIMITS.message) return message;
  const party = message.match(PARTY_SIZE)?.[0] ?? "";
  return message.slice(0, RSVP_LIMITS.message - party.length).trimEnd() + party;
}

/** How two spellings of one guest's name are compared: case and extra spaces do not count. */
export function guestNameKey(name: unknown): string {
  return typeof name === "string" ? name.normalize("NFC").trim().replace(/\s+/g, " ").toLowerCase() : "";
}

/**
 * The couple's notes with the guest's message as one `RSVP: ` line at the end. `notes` belongs to the couple, so
 * only our own earlier line is replaced; everything they wrote stays as it is.
 */
export function withRsvpMessage(notes: unknown, message: string): string {
  // One line, so the next RSVP can find and replace all of it.
  const line = RSVP_PREFIX + message.trim().replace(/\s+/g, " ");
  const current = typeof notes === "string" ? notes : "";
  if (!current.trim()) return line;
  const lines = current.split("\n");
  // The last match: ours is added at the end, so an earlier one is more likely the couple's own text.
  const ours = lines.filter((l) => l.startsWith(RSVP_PREFIX)).at(-1);
  if (ours === undefined) return `${current.trimEnd()}\n${line}`;
  lines[lines.lastIndexOf(ours)] = line;
  return lines.join("\n");
}

/**
 * The notes after a new answer without a message. The forms send no party size for one guest or a "no", so the size
 * from the earlier answer is out of date and goes; what the guest wrote (an allergy, for example) stays.
 */
export function withoutPartySize(notes: unknown): string | null {
  if (typeof notes !== "string") return null;
  const lines = notes.split("\n");
  const ours = lines.filter((l) => l.startsWith(RSVP_PREFIX)).at(-1);
  if (ours === undefined) return notes;
  const at = lines.lastIndexOf(ours);
  const words = ours.slice(RSVP_PREFIX.length).replace(PARTY_SIZE, "").trim();
  if (words) lines[at] = RSVP_PREFIX + words;
  else lines.splice(at, 1);
  return lines.join("\n") || null;
}

export function createRsvpCore(model: RsvpModel, now: () => Date = () => new Date()) {
  // Finding a guest and then creating one is two steps, so a double tap would otherwise add the guest twice.
  // Per guest, not per couple: one slow write must not hold up every other guest's answer.
  const lock = new KeyedLock();

  return function saveRsvp(actorSheetId: string, input: RsvpSubmissionInput): Promise<void> {
    const key = guestNameKey(input.name);
    return lock.run(`${actorSheetId}:${key}`, async () => {
      const matches = (await model.listGuests(actorSheetId)).filter((g) => g.guest_id && guestNameKey(g.name) === key);
      // Rows typed straight into the sheet can lack an id; an update by that blank id would change all of them.
      // The exact spelling wins when the couple has two guests whose names differ only by case.
      const existing = matches.find((g) => g.name === input.name) ?? matches[0];
      const data: Record<string, unknown> = {
        status: input.attending ? "confirmed" : "declined",
        plus_one: input.plusOne,
        confirmed_date: now().toISOString(),
      };
      if (input.message) data.notes = withRsvpMessage(existing?.notes, input.message);
      else if (existing?.notes) data.notes = withoutPartySize(existing.notes);

      if (existing) await model.updateGuest(actorSheetId, existing.guest_id as string, data);
      else await model.createGuest(actorSheetId, { guest_id: randomUUID(), name: input.name, ...data });
    });
  };
}
