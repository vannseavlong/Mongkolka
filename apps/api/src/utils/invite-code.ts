import { randomInt } from "node:crypto";

// Lower-case letters and digits without the look-alikes (0/o, 1/l/i): easy to read out or retype.
const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";
export const INVITE_CODE_LENGTH = 10;
// 31 symbols ^ 10 is about 49 bits: not guessable by trying codes against the public endpoint.
const INVITE_CODE_PATTERN = new RegExp(`^[${ALPHABET}]{${INVITE_CODE_LENGTH}}$`);

export function generateInviteCode(): string {
  let code = "";
  for (let i = 0; i < INVITE_CODE_LENGTH; i += 1) code += ALPHABET[randomInt(ALPHABET.length)];
  return code;
}

/** Shape check only, so the public endpoint never looks up arbitrary strings. */
export function isInviteCode(value: unknown): value is string {
  return typeof value === "string" && INVITE_CODE_PATTERN.test(value);
}

/** What the invitation greets: the guest and their plus-one, comma-joined like the `?name=` link did. */
export function inviteNames(guest: { name?: unknown; plus_one?: unknown; plus_one_name?: unknown }): string {
  const names = [guest.name, guest.plus_one ? guest.plus_one_name : null]
    .filter((n): n is string => typeof n === "string" && n.trim() !== "")
    .map((n) => n.trim().replace(/,/g, " "));
  return names.join(",");
}
