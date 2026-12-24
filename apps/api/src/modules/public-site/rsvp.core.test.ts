import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createRsvpCore, guestNameKey, parseRsvp, RSVP_LIMITS, withRsvpMessage } from "./rsvp.core.js";

type Guest = Record<string, unknown>;

function setup(initial: Guest[] = []) {
  const guests = initial.map((g) => ({ ...g }));
  const tick = () => new Promise((r) => setTimeout(r, 5)); // widen the race window
  const save = createRsvpCore({
    listGuests: async () => {
      const snapshot = guests.map((g) => ({ ...g }));
      await tick();
      return snapshot;
    },
    createGuest: async (_s, data) => {
      await tick();
      guests.push(data);
    },
    updateGuest: async (_s, id, data) => {
      await tick();
      Object.assign(guests.find((g) => g.guest_id === id)!, data);
    },
  });
  return { guests, save };
}
const rsvp = (name: string, message?: string, attending = true) => ({ name, attending, plusOne: false, message });

describe("parseRsvp", () => {
  const body = { name: "Dara", attending: true };
  it("trims the name and message", () => {
    assert.deepEqual(parseRsvp({ ...body, name: "  Dara  ", message: " hi ", plusOne: true }), {
      ok: true,
      input: { name: "Dara", attending: true, plusOne: true, message: "hi" },
    });
  });
  it("needs a name and an answer", () => {
    for (const bad of [undefined, {}, { name: "Dara" }, { ...body, name: "   " }, { ...body, name: 5 }, { ...body, attending: "yes" }]) {
      assert.equal(parseRsvp(bad).ok, false, JSON.stringify(bad));
    }
  });
  it("takes the longest answer the live forms send as it is", () => {
    const message = `${"m".repeat(500)}\nGuests: 4`;
    assert.deepEqual(parseRsvp({ ...body, name: "a".repeat(80), message }), { ok: true, input: { name: "a".repeat(80), attending: true, plusOne: false, message } });
  });
  it("cuts what is far too long instead of refusing the guest, and keeps the party size", () => {
    const parsed = parseRsvp({ ...body, name: "a".repeat(500), message: `${"m".repeat(9000)}\nGuests: 4` });
    assert.ok(parsed.ok);
    assert.equal(parsed.input.name.length, RSVP_LIMITS.name);
    assert.equal(parsed.input.message!.length, RSVP_LIMITS.message);
    assert.ok(parsed.input.message!.endsWith("m\nGuests: 4"));
  });
});

describe("withRsvpMessage", () => {
  it("adds one line and keeps the couple's text", () => {
    assert.equal(withRsvpMessage(null, "See you!"), "RSVP: See you!");
    assert.equal(withRsvpMessage("Vegetarian\nTable 4", "See you!"), "Vegetarian\nTable 4\nRSVP: See you!");
  });
  it("replaces only its own earlier line, wherever the couple wrote around it", () => {
    assert.equal(withRsvpMessage("Vegetarian\nRSVP: old\nTable 4", "new"), "Vegetarian\nRSVP: new\nTable 4");
  });
  it("keeps a message with line breaks on one line, so a later one replaces all of it", () => {
    const first = withRsvpMessage("Table 4", "one\ntwo\r\nRSVP: three");
    assert.equal(first, "Table 4\nRSVP: one two RSVP: three");
    assert.equal(withRsvpMessage(first, "four"), "Table 4\nRSVP: four");
  });
});

describe("saveRsvp", () => {
  it("creates a new guest", async () => {
    const { guests, save } = setup();
    await save("s1", rsvp("Dara", "hello", false));
    assert.equal(guests.length, 1);
    assert.deepEqual([guests[0]!.name, guests[0]!.status, guests[0]!.notes], ["Dara", "declined", "RSVP: hello"]);
  });
  it("matches a returning guest ignoring case and extra spaces, and keeps the couple's spelling", async () => {
    const { guests, save } = setup([{ guest_id: "g1", name: "Sok  Dara", notes: "Vegetarian" }]);
    await save("s1", rsvp("sok dara", "hi"));
    assert.equal(guests.length, 1);
    assert.deepEqual([guests[0]!.name, guests[0]!.status, guests[0]!.notes], ["Sok  Dara", "confirmed", "Vegetarian\nRSVP: hi"]);
  });
  it("prefers the exact spelling when two guests differ only by case", async () => {
    const { guests, save } = setup([{ guest_id: "g1", name: "DARA" }, { guest_id: "g2", name: "Dara" }]);
    await save("s1", rsvp("Dara"));
    assert.deepEqual(guests.map((g) => g.status), [undefined, "confirmed"]);
  });
  it("leaves the notes alone when the guest writes no message", async () => {
    const { guests, save } = setup([{ guest_id: "g1", name: "Dara", notes: "Vegetarian\nRSVP: hi" }]);
    await save("s1", rsvp("Dara"));
    assert.equal(guests[0]!.notes, "Vegetarian\nRSVP: hi");
  });
  it("drops an out-of-date party size, and keeps the guest's words and the couple's", async () => {
    const { guests, save } = setup([{ guest_id: "g1", name: "Dara", notes: "Table 4" }]);
    await save("s1", rsvp("Dara", "No peanuts\nGuests: 4"));
    await save("s1", rsvp("Dara", undefined, false));
    assert.equal(guests[0]!.notes, "Table 4\nRSVP: No peanuts");
    await save("s1", rsvp("Dara", "Guests: 3"));
    await save("s1", rsvp("Dara"));
    assert.equal(guests[0]!.notes, "Table 4");
  });
  it("never updates by a blank id, which would change every guest without one", async () => {
    const { guests, save } = setup([{ guest_id: null, name: "Dara" }, { guest_id: null, name: "Mey" }]);
    await save("s1", rsvp("Dara"));
    assert.deepEqual(guests.map((g) => g.status), [undefined, undefined, "confirmed"]);
  });
  it("two submissions at once make one guest", async () => {
    const { guests, save } = setup();
    await Promise.all([save("s1", rsvp("Dara", "one")), save("s1", rsvp(" dara ", "two"))]);
    assert.equal(guests.length, 1);
    assert.equal(guests[0]!.notes, "RSVP: two");
  });
  it("a failed write does not block the guest's next try", async () => {
    let fail = true;
    const created: Guest[] = [];
    const save = createRsvpCore({
      listGuests: async () => [],
      createGuest: async (_s, d) => {
        if (fail) throw new Error("sheet down");
        created.push(d);
      },
      updateGuest: async () => undefined,
    });
    await assert.rejects(save("s1", rsvp("Dara")));
    fail = false;
    await save("s1", rsvp("Dara"));
    assert.equal(created.length, 1);
  });
});

describe("guestNameKey", () => {
  it("never matches a real name to an unreadable one", () => {
    assert.equal(guestNameKey(null), "");
    assert.notEqual(guestNameKey("Dara"), guestNameKey("Dana"));
  });
});
