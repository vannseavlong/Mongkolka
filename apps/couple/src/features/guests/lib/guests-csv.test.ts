import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Guest } from "../data/schema";
import { csvCell, guestsCsvFileName, guestsToCsv } from "./guests-csv";

const guest = (over: Partial<Guest> = {}): Guest => ({
  guest_id: "internal-id-1",
  name: "Sample Guest",
  telegram: null,
  phone: null,
  status: "no-response",
  plus_one: false,
  plus_one_name: null,
  invited_date: null,
  confirmed_date: null,
  group: null,
  notes: null,
  ...over,
});

/** One guest's row as { column: raw cell }. Only for rows without quoted commas or line breaks. */
function rowOf(g: Guest): Record<string, string> {
  const [head, row] = guestsToCsv([g]).slice(1).split("\r\n");
  const cells = row.split(",");
  return Object.fromEntries(head.split(",").map((title, i) => [title, cells[i]]));
}

describe("guestsToCsv", () => {
  it("starts with a BOM and keeps Khmer names as they are", () => {
    const csv = guestsToCsv([guest({ name: "សុខ ដារ៉ា" })]);
    assert.deepEqual([...new TextEncoder().encode(csv).slice(0, 3)], [0xef, 0xbb, 0xbf]);
    assert.ok(csv.includes("\r\nសុខ ដារ៉ា,"));
  });
  it("shows the RSVP and other values in plain words", () => {
    const row = rowOf(guest({ status: "invited-in-person", plus_one: true, plus_one_name: "Plus Person", expected_guests: 2, group: "family", gift_amount: 50.5 }));
    assert.equal(row.RSVP, "Invited in person");
    assert.equal(row["Plus one"], "Yes");
    assert.equal(row["Plus one name"], "Plus Person");
    assert.equal(row["Expected guests"], "2");
    assert.equal(row.Group, "Family");
    assert.equal(row["Gift amount"], "50.5");
  });
  it("leaves out ids, invite codes and any field it does not know", () => {
    const fromApi = { ...guest(), invite_code: "SECRETCODE", _id: "row-9", new_field: "surprise" } as Guest;
    const csv = guestsToCsv([fromApi]);
    for (const hidden of ["internal-id-1", "SECRETCODE", "row-9", "surprise", "guest_id", "invite_code"]) assert.ok(!csv.includes(hidden), hidden);
  });
  it("writes every row with the same number of cells, and no undefined or null", () => {
    const lines = guestsToCsv([guest(), guest({ gift_amount: 0 })]).trimEnd().split("\r\n");
    assert.equal(lines.length, 3);
    assert.equal(new Set(lines.map((l) => l.split(",").length)).size, 1);
    assert.doesNotMatch(lines.join(), /undefined|null|NaN/);
  });
  it("gives only the headings for an empty list", () => {
    assert.match(guestsToCsv([]), /^\uFEFFName,RSVP,.*\r\n$/);
  });
});

describe("csvCell", () => {
  it("quotes commas, quotes and line breaks", () => {
    assert.equal(csvCell("Table 4, near the stage"), '"Table 4, near the stage"');
    assert.equal(csvCell('Known as "Nana"'), '"Known as ""Nana"""');
    assert.equal(csvCell("line one\nline two"), '"line one\nline two"');
    assert.equal(csvCell("line one\r\nline two"), '"line one\r\nline two"');
    assert.equal(csvCell("plain"), "plain");
  });
  it("stops a cell from running as a formula", () => {
    for (const bad of ["=1+1", "+1+1", "-1+1", "@SUM(A1)", "  =1+1", "\t=1+1", "\u00a0=1+1", "\uFF1D1+1", "\uFF20SUM(A1)"]) assert.ok(csvCell(bad).startsWith("'"), JSON.stringify(bad));
    assert.equal(csvCell('=HYPERLINK("https://example.com","Open")'), `"'=HYPERLINK(""https://example.com"",""Open"")"`);
    assert.equal(csvCell("Sok;=1+1"), "Sok;'=1+1");
    assert.equal(csvCell("Sok; @SUM(A1)"), "Sok; '@SUM(A1)");
    assert.equal(csvCell("\n=1+1"), `"'\n=1+1"`);
  });
  it("keeps phone numbers readable: a + is not a sum and the first 0 stays", () => {
    assert.equal(csvCell("+855 12 000 000"), "'+855 12 000 000");
    assert.equal(csvCell("012000000"), "'012000000");
    assert.equal(csvCell("012 000 000"), "'012 000 000");
  });
  it("leaves ordinary values alone", () => {
    for (const ok of ["2027-01-07", "0", "Aunt - mother's side", "a=b", "0 people"]) assert.equal(csvCell(ok), ok);
    assert.equal(csvCell(0), "0");
    assert.equal(csvCell(true), "Yes");
    assert.equal(csvCell(false), "No");
    assert.equal(csvCell(null), "");
    assert.equal(csvCell(undefined), "");
  });
});

describe("guestsCsvFileName", () => {
  it("uses the local calendar day", () => {
    assert.equal(guestsCsvFileName(new Date(2027, 0, 7, 0, 5)), "guest-list-2027-01-07.csv");
  });
});
