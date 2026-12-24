import { randomUUID } from "node:crypto";
import { KeyedLock } from "../../utils/keyed-lock.js";

/** Rules for a guest's RSVP. Kept free of database imports so they can be tested with an in-memory guest list. */

export const RSVP_LIMITS = { name: 80, message: 500 } as const;
const RSVP_PREFIX = "RSVP: ";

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
  const cleanName = typeof name === "string" ? name.trim() : "";
  if (!cleanName || typeof attending !== "boolean") return { ok: false, error: "name and attending are required" };
  if (cleanName.length > RSVP_LIMITS.name) return { ok: false, error: `name must be at most ${RSVP_LIMITS.name} characters` };
  const cleanMessage = typeof message === "string" ? message.trim() : "";
  if (cleanMessage.length > RSVP_LIMITS.message) {
    return { ok: false, error: `message must be at most ${RSVP_LIMITS.message} characters` };
  }
  return { ok: true, input: { name: cleanName, attending, plusOne: Boolean(plusOne), message: cleanMessage || undefined } };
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

export function createRsvpCore(model: RsvpModel, now: () => Date = () => new Date()) {
  // Finding a guest and then creating one is two steps, so a double tap would otherwise add the guest twice.
  // Per guest, not per couple: one slow write must not hold up every other guest's answer.
  const lock = new KeyedLock();

  return function saveRsvp(actorSheetId: string, input: RsvpSubmissionInput): Promise<void> {
    const key = guestNameKey(input.name);
    return lock.run(`${actorSheetId}:${key}`, async () => {
      const matches = (await model.listGuests(actorSheetId)).filter((g) => guestNameKey(g.name) === key);
      // The exact spelling wins when the couple has two guests whose names differ only by case.
      const existing = matches.find((g) => g.name === input.name) ?? matches[0];
      const data: Record<string, unknown> = {
        status: input.attending ? "confirmed" : "declined",
        plus_one: input.plusOne,
        confirmed_date: now().toISOString(),
      };
      if (input.message) data.notes = withRsvpMessage(existing?.notes, input.message);

      if (existing) await model.updateGuest(actorSheetId, existing.guest_id as string, data);
      else await model.createGuest(actorSheetId, { guest_id: randomUUID(), name: input.name, ...data });
    });
  };
}
