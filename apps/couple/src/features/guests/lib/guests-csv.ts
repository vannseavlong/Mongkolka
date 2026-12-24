import type { Guest } from "../data/schema";

/** Tells Excel the file is UTF-8. Without it Khmer names open as broken characters. */
const BOM = "\uFEFF";
const NEW_LINE = "\r\n";

type Cell = string | number | boolean | null | undefined;

/** Only what the couple sees on the Guests page. A field that is not listed here (ids, invite codes) never leaves. */
const COLUMNS: Array<[title: string, value: (g: Guest) => Cell]> = [
  ["Name", (g) => g.name],
  ["RSVP", (g) => label(g.status)],
  ["Plus one", (g) => g.plus_one],
  ["Plus one name", (g) => g.plus_one_name],
  ["Expected guests", (g) => g.expected_guests],
  ["People invited", (g) => g.people_invited],
  ["Group", (g) => label(g.group)],
  ["Relationship", (g) => g.relationship],
  ["Phone", (g) => g.phone],
  ["Telegram", (g) => g.telegram],
  ["Facebook", (g) => g.facebook],
  ["Contact by", (g) => label(g.contact_method)],
  ["Invitation", (g) => label(g.invitation_method)],
  ["Invitation sent", (g) => g.invitation_sent],
  ["Invited on", (g) => g.invited_date],
  ["Confirmed on", (g) => g.confirmed_date],
  ["Gift", (g) => label(g.gift_status)],
  ["Gift type", (g) => label(g.gift_type)],
  ["Gift amount", (g) => g.gift_amount],
  ["Gift currency", (g) => g.gift_currency],
  ["Gift received on", (g) => g.gift_received_date],
  ["Gift note", (g) => g.gift_note],
  ["Notes", (g) => g.notes],
];

/** The guest list as the text of a .csv file. */
export function guestsToCsv(guests: Guest[]): string {
  const rows = [COLUMNS.map(([title]) => title), ...guests.map((g) => COLUMNS.map(([, value]) => value(g)))];
  return BOM + rows.map((row) => row.map(csvCell).join(",") + NEW_LINE).join("");
}

/** "guest-list-2027-01-07.csv", using the reader's own calendar day. */
export function guestsCsvFileName(today: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `guest-list-${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}.csv`;
}

/** One cell: made safe to open in a spreadsheet, then quoted if it holds a character CSV gives meaning to. */
export function csvCell(value: Cell): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  const text = keepAsText(String(value));
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/**
 * Guests can write some of these values themselves, and a spreadsheet runs a cell that starts with = + - or @ (also
 * after spaces, or in their full-width forms). A leading apostrophe makes it plain text and leaves the value readable.
 * The same mark keeps the first 0 of a phone number such as 012 345 678, which Excel would otherwise drop.
 */
function keepAsText(text: string): string {
  const couldRun = /^\s*[=+\-@\uFF1D\uFF0B\uFF0D\uFF20]/.test(text) || /^[\t\r\n]/.test(text);
  const losesZero = /^0[\d\s]+$/.test(text);
  // Where Excel splits on ";" (or a tab), what follows one starts a new cell, so the same mark goes there.
  const safe = text.replace(/([;\t][\s"]*)(?=[=+\-@\uFF1D\uFF0B\uFF0D\uFF20])/g, "$1'");
  return couldRun || losesZero ? `'${safe}` : safe;
}

/** "invited-in-person" to "Invited in person". */
function label(value: string | null | undefined): string {
  const words = (value ?? "").replace(/-/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}
