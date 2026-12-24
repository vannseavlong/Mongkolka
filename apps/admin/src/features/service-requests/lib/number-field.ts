export type Parsed = { value: number | null; error: null } | { value: null; error: string };

/** Reads a typed number. Empty is a valid "no value"; whether that is allowed is up to the form. */
export function parseNumber(text: string, max: number, decimals: 0 | 2 = 2): Parsed {
  const typed = text.trim();
  if (!typed) return { value: null, error: null };
  const format = decimals ? /^\d+(\.\d{1,2})?$/ : /^\d+$/;
  if (!format.test(typed)) {
    return { value: null, error: decimals ? "Enter a number like 120 or 120.50." : "Enter a whole number." };
  }
  const value = Number(typed);
  if (value > max) return { value: null, error: `Enter ${max.toLocaleString("en-US")} or less.` };
  return { value, error: null };
}

export const MONEY_MAX = 100_000;
