import type { SubmitContactMessageInput } from "../contact-messages/contact-messages.service.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** 254 is the longest address that can receive mail. The rest is roomy for a person and small for the sheet. */
export const CONTACT_LIMITS = { name: 100, email: 254, subject: 200, message: 5000 } as const;

export function parseContactMessage(body: unknown): { ok: true; input: SubmitContactMessageInput } | { ok: false; error: string } {
  const raw = (body ?? {}) as Record<string, unknown>;
  const text = (field: keyof typeof CONTACT_LIMITS) => (typeof raw[field] === "string" ? (raw[field] as string).trim() : "");
  const input = { name: text("name"), email: text("email"), subject: text("subject"), message: text("message") };
  // Length first: the email pattern never runs on a very long string.
  for (const field of Object.keys(CONTACT_LIMITS) as Array<keyof typeof CONTACT_LIMITS>) {
    if (input[field].length > CONTACT_LIMITS[field]) {
      return { ok: false, error: `${field} must be at most ${CONTACT_LIMITS[field]} characters` };
    }
  }
  if (!input.name || !input.message || !EMAIL_RE.test(input.email)) {
    return { ok: false, error: "name, a valid email, and message are required" };
  }
  return { ok: true, input: { ...input, subject: input.subject || undefined } };
}
