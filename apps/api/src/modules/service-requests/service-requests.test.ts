import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  STATUSES,
  isQuoteExpired,
  nextQuotedAt,
  plan,
  validateIntake,
  validateQuote,
  validateTracking,
  type Action,
  type Outcome,
  type ServiceRequestRow,
} from "./service-requests.core.js";
import { TableNotReadyError, guardTable } from "./service-requests.errors.js";
import { createServiceRequestsService, type ServiceRequestsModelPort } from "./service-requests.service.js";

const T0 = new Date("2027-01-10T03:00:00.000Z");
const HOUR = 60 * 60 * 1000;
const later = (ms: number) => new Date(T0.getTime() + ms);
const SUMMARY = "A calm green design with our own monogram";
const INTAKE = { kind: "design", summary: SUMMARY };
const QUOTE = {
  quote_amount: 120.5,
  quote_annual_cost: 15,
  quote_scope: "One custom design",
  quote_timeline: "Two weeks",
  quote_revisions: 2,
  quote_exclusions: "Printing",
  quote_valid_until: "2027-01-31",
};

function memoryModel(couples: Record<string, string> = { c1: "active", c2: "active" }) {
  const rows: ServiceRequestRow[] = [];
  let writes = 0;
  const model = {
    listByCouple: async (id: string) => rows.filter((r) => r.couple_id === id).map((r) => ({ ...r })),
    list: async (status?: string) => rows.filter((r) => !status || r.status === status).map((r) => ({ ...r })),
    findById: async (id: string) => structuredClone(rows.find((r) => r.request_id === id) ?? null),
    create: async (r: Record<string, unknown>) => void rows.push({ ...(r as unknown as ServiceRequestRow) }),
    update: async (id: string, d: Record<string, unknown>) => {
      writes += 1;
      Object.assign(rows.find((r) => r.request_id === id)!, d);
    },
    findCouple: async (id: string) => (couples[id] ? { couple_id: id, slug: `slug-${id}`, partner1_name: "A", partner2_name: "B", status: couples[id] } : null),
    listCouples: async () => Object.keys(couples).map((id) => ({ couple_id: id, slug: `slug-${id}`, partner1_name: "A", partner2_name: "B" })),
  } as unknown as ServiceRequestsModelPort;
  return { model, rows, writes: () => writes, service: createServiceRequestsService(model) };
}

function value<T>(r: Outcome<T>): T {
  assert.ok(r.ok, r.ok ? "" : r.message);
  return r.value;
}
function refused(r: Outcome<unknown>, kind: string, code?: string) {
  assert.ok(!r.ok, "expected a refusal");
  assert.equal(r.kind, kind, r.message);
  assert.equal(r.code, code);
}

async function quoted(w: ReturnType<typeof memoryModel>, couple = "c1") {
  const { request_id: id } = value(await w.service.create(couple, "u1", INTAKE, T0));
  const { quoted_at } = value(await w.service.saveQuote(id, QUOTE, T0));
  return { id, quoted_at: quoted_at as string };
}

describe("service request transitions", () => {
  const ALLOWED: Record<Action, string[]> = {
    review: ["received"],
    quote: ["received", "reviewing", "quoted"],
    accept: ["quoted"],
    decline: ["received", "reviewing", "quoted"],
    start: ["accepted", "delivered"],
    deliver: ["in_progress"],
    close: ["accepted", "in_progress", "delivered"],
  };
  const DONE: Record<Action, string> = {
    review: "reviewing", quote: "quoted", accept: "accepted", decline: "declined", start: "in_progress", deliver: "delivered", close: "closed",
  };
  for (const action of Object.keys(ALLOWED) as Action[]) {
    it(`${action}: applies, repeats or is refused from every status`, () => {
      for (const status of [...STATUSES, "typo"]) {
        const r = plan(action, status);
        const want = ALLOWED[action].includes(status) ? "apply" : status === DONE[action] ? "repeat" : "conflict";
        assert.equal(r.ok ? r.value : r.kind, want, `${action} from ${status}`);
      }
    });
  }
});

describe("service request rules", () => {
  const bad = (r: Outcome<unknown>, why: string) => assert.ok(!r.ok && r.kind === "invalid", why);

  it("checks the intake", () => {
    const v = value(validateIntake({ ...INTAKE, summary: `  ${SUMMARY}  `, reference_links: [" https://example.com/a "], needed_by: "2027-03-01" }));
    assert.deepEqual(v, { kind: "design", summary: SUMMARY, reference_links: ["https://example.com/a"], desired_domain: null, needed_by: "2027-03-01" });
    for (const [why, patch] of Object.entries({
      "unknown kind": { kind: "logo" },
      "short summary": { summary: "         short        " },
      "long summary": { summary: "x".repeat(2001) },
      "summary not text": { summary: 12345678901 },
      "http link": { reference_links: ["http://example.com"] },
      "script link": { reference_links: ["javascript:alert(1)"] },
      "link with a space": { reference_links: ["https://example.com/a b"] },
      "address hidden behind a name": { reference_links: ["https://mongkolka.web.app@example.com/x"] },
      "no host": { reference_links: ["https://"] },
      "long link": { reference_links: [`https://example.com/${"a".repeat(500)}`] },
      "six links": { reference_links: Array(6).fill("https://example.com") },
      "links not a list": { reference_links: "https://example.com" },
      "bad date": { needed_by: "01/03/2027" },
      "impossible date": { needed_by: "2027-02-30" },
      "domain missing": { kind: "domain" },
      "domain invalid": { kind: "domain", desired_domain: "not a domain" },
      "platform domain": { kind: "domain", desired_domain: "us.platform.com" },
    })) bad(validateIntake({ ...INTAKE, ...patch }, "platform.com"), why);
    bad(validateIntake(undefined), "no body");
    bad(validateIntake("text"), "not an object");
    assert.equal(value(validateIntake({ ...INTAKE, kind: "domain", desired_domain: "https://www.Our-Day.com/x" })).desired_domain, "our-day.com");
    assert.equal(value(validateIntake({ ...INTAKE, summary: "x".repeat(10) })).summary.length, 10);
  });

  it("checks the quote", () => {
    value(validateQuote(QUOTE, T0));
    assert.equal(value(validateQuote({ ...QUOTE, quote_amount: 0, quote_revisions: 0 }, T0)).quote_amount, 0);
    assert.equal(value(validateQuote({ ...QUOTE, quote_amount: 0.29 }, T0)).quote_amount, 0.29);
    const without = value(validateQuote({ ...QUOTE, quote_annual_cost: undefined, quote_exclusions: "" }, T0));
    assert.deepEqual([without.quote_annual_cost, without.quote_exclusions], [null, null]);
    for (const [why, patch] of Object.entries({
      "text amount": { quote_amount: "120" },
      "missing amount": { quote_amount: undefined },
      "negative": { quote_amount: -1 },
      "too much": { quote_amount: 100000.01 },
      "three decimals": { quote_amount: 1.005 },
      "NaN": { quote_amount: NaN },
      "annual": { quote_annual_cost: 100001 },
      "scope": { quote_scope: " " },
      "timeline": { quote_timeline: undefined },
      "long exclusions": { quote_exclusions: "x".repeat(2001) },
      "half a revision": { quote_revisions: 1.5 },
      "21 revisions": { quote_revisions: 21 },
      "no date": { quote_valid_until: undefined },
      "past date": { quote_valid_until: "2027-01-09" },
    })) bad(validateQuote({ ...QUOTE, ...patch }, T0), why);
  });

  it("checks tracking, clears empty fields and ignores unknown ones", () => {
    assert.deepEqual(value(validateTracking({ admin_note: "", hours_spent: 1.5, status: "closed", quote_amount: 1 })), { admin_note: null, hours_spent: 1.5 });
    for (const b of [{}, undefined, { status: "closed" }, { hours_spent: 10001 }, { direct_cost: "5" }, { amount_collected: -1 }]) bad(validateTracking(b), JSON.stringify(b));
  });

  it("a quote is good to the end of its last day in Cambodia, and an unreadable date is expired", () => {
    for (const stored of ["2027-01-31", "2027-01-31T00:00:00.000Z"]) {
      assert.equal(isQuoteExpired(stored, new Date("2027-01-31T16:59:59.999Z")), false);
      assert.equal(isQuoteExpired(stored, new Date("2027-01-31T17:00:00.000Z")), true);
    }
    for (const v of [null, undefined, "", "soon"]) assert.equal(isQuoteExpired(v, T0), true);
  });

  it("two quotes saved in the same millisecond still differ", () => {
    assert.equal(nextQuotedAt(T0.toISOString(), T0), later(1).toISOString());
    assert.equal(nextQuotedAt(null, T0), T0.toISOString());
  });
});

describe("service request service", () => {
  it("runs the whole path from intake to closed, and a repeat writes nothing", async () => {
    const w = memoryModel();
    const { id, quoted_at } = await quoted(w);
    assert.equal(value(await w.service.accept("c1", id, quoted_at, T0)).status, "accepted");
    const n = w.writes();
    assert.equal(value(await w.service.accept("c1", id, quoted_at, later(90 * 24 * HOUR))).status, "accepted", "a retry works even after the date");
    assert.equal(w.writes(), n);
    for (const status of ["in_progress", "delivered", "in_progress", "delivered", "closed"]) {
      assert.equal(value(await w.service.setStatus(id, status, undefined, T0)).status, status);
    }
    const closed = value(await w.service.setStatus(id, "closed", undefined, T0));
    assert.deepEqual([closed.status, closed.closed_by, closed.closed_reason, closed.decided_at], ["closed", "admin", null, T0.toISOString()]);
  });

  it("refuses a changed, unnamed or expired quote and stores nothing", async () => {
    const w = memoryModel();
    const { id, quoted_at } = await quoted(w);
    const second = value(await w.service.saveQuote(id, { ...QUOTE, quote_amount: 900 }, T0));
    assert.notEqual(second.quoted_at, quoted_at);
    const n = w.writes();
    refused(await w.service.accept("c1", id, quoted_at, T0), "conflict", "quote_changed");
    refused(await w.service.accept("c1", id, undefined, T0), "invalid");
    refused(await w.service.accept("c1", id, second.quoted_at, new Date("2027-01-31T17:00:00Z")), "conflict", "quote_expired");
    assert.equal(w.writes(), n);
    value(await w.service.accept("c1", id, second.quoted_at, T0));
    refused(await w.service.accept("c1", id, quoted_at, T0), "conflict", "quote_changed");
    refused(await w.service.saveQuote(id, QUOTE, T0), "conflict");
    refused(await w.service.decline("c1", id, undefined, T0), "conflict");
  });

  it("saving a quote while the couple accepts the old one never leaves an accepted unseen price", async () => {
    const w = memoryModel();
    const { id, quoted_at } = await quoted(w);
    const [q, a] = await Promise.all([w.service.saveQuote(id, { ...QUOTE, quote_amount: 900 }, later(1)), w.service.accept("c1", id, quoted_at, later(1))]);
    assert.ok(q.ok);
    refused(a, "conflict", "quote_changed");
    assert.equal(w.rows[0]!.status, "quoted");
  });

  it("a new quote clears optional fields left out", async () => {
    const w = memoryModel();
    const { id } = await quoted(w);
    const again = value(await w.service.saveQuote(id, { ...QUOTE, quote_annual_cost: undefined, quote_exclusions: undefined }, T0));
    assert.deepEqual([again.quote_annual_cost, again.quote_exclusions], [null, null]);
  });

  it("declines: the couple needs no reason, an admin does", async () => {
    const w = memoryModel();
    const a = value(await w.service.create("c1", "u1", INTAKE, T0));
    refused(await w.service.setStatus(a.request_id, "declined", " ", T0), "invalid");
    const byAdmin = value(await w.service.setStatus(a.request_id, "declined", "Out of scope", T0));
    assert.deepEqual([byAdmin.closed_by, byAdmin.closed_reason], ["admin", "Out of scope"]);
    const b = value(await w.service.create("c1", "u1", INTAKE, T0));
    const byCouple = value(await w.service.decline("c1", b.request_id, undefined, T0));
    assert.deepEqual([byCouple.status, byCouple.closed_by, byCouple.closed_reason], ["declined", "couple", null]);
  });

  it("closing unfinished work needs a reason; statuses an admin cannot set are invalid", async () => {
    const w = memoryModel();
    const { id, quoted_at } = await quoted(w);
    await w.service.accept("c1", id, quoted_at, T0);
    refused(await w.service.setStatus(id, "closed", undefined, T0), "invalid");
    for (const s of ["accepted", "quoted", "received", "bogus", undefined, "__proto__"]) refused(await w.service.setStatus(id, s, "x", T0), "invalid");
    assert.equal(value(await w.service.setStatus(id, "closed", "Couple cancelled", T0)).closed_reason, "Couple cancelled");
    refused(await w.service.setStatus("nope", "closed", "x", T0), "not_found");
  });

  it("a couple sees only its own requests and none of the internal fields", async () => {
    const w = memoryModel();
    const { id, quoted_at } = await quoted(w, "c1");
    await w.service.saveTracking(id, { admin_note: "INTERNAL", hours_spent: 3, direct_cost: 4, amount_collected: 5 });
    assert.deepEqual(await w.service.listForCouple("c2"), []);
    refused(await w.service.accept("c2", id, quoted_at, T0), "not_found");
    refused(await w.service.decline("c2", id, undefined, T0), "not_found");
    const seen = [...(await w.service.listForCouple("c1")), value(await w.service.accept("c1", id, quoted_at, T0))];
    for (const r of seen) {
      for (const hidden of ["couple_id", "requested_by", "admin_note", "hours_spent", "direct_cost", "amount_collected"]) assert.ok(!(hidden in r), hidden);
      assert.ok(!JSON.stringify(r).includes("INTERNAL"));
    }
  });

  it("limits open requests and new ones per day, per couple; delivered work does not block", async () => {
    const w = memoryModel();
    const make = (now = T0) => w.service.create("c1", "u1", INTAKE, now);
    const ids = [];
    for (let i = 0; i < 3; i++) ids.push(value(await make()).request_id);
    refused(await make(), "conflict");
    assert.ok((await w.service.create("c2", "u2", INTAKE, T0)).ok);
    await w.service.decline("c1", ids[0]!, undefined, T0);
    w.rows.find((r) => r.request_id === ids[1])!.status = "delivered";
    value(await make());
    value(await make());
    await w.service.decline("c1", ids[2]!, undefined, T0);
    refused(await make(), "rate_limited");
    value(await make(later(24 * HOUR)));
  });

  it("parallel creates cannot pass the open limit", async () => {
    const w = memoryModel();
    const all = await Promise.all(Array.from({ length: 6 }, () => w.service.create("c1", "u1", INTAKE, T0)));
    assert.equal(all.filter((r) => r.ok).length, 3);
  });

  it("refuses an inactive couple", async () => {
    refused(await memoryModel({ c1: "suspended" }).service.create("c1", "u1", INTAKE, T0), "forbidden");
  });

  it("the admin list is newest first, filters, and names the couple", async () => {
    const w = memoryModel();
    await w.service.create("c1", "u1", INTAKE, T0);
    const b = value(await w.service.create("c2", "u2", INTAKE, later(1000)));
    await w.service.setStatus(b.request_id, "reviewing", undefined, T0);
    const all = value(await w.service.listForAdmin());
    assert.deepEqual(all.map((r) => [r.couple_name, r.couple_slug]), [["A & B", "slug-c2"], ["A & B", "slug-c1"]]);
    assert.equal(value(await w.service.listForAdmin("received")).length, 1);
    refused(await w.service.listForAdmin("bogus"), "invalid");
  });
});

describe("table guard", () => {
  it("recognises only this table's missing tab", async () => {
    const boom = (m: string) => guardTable(() => Promise.reject(new Error(m)));
    await assert.rejects(boom("Unable to parse range: service_requests!A:ZZ"), TableNotReadyError);
    await assert.rejects(boom("Unable to parse range: users!A:ZZ"), (e) => !(e instanceof TableNotReadyError));
    await assert.rejects(boom("Quota exceeded"), (e) => !(e instanceof TableNotReadyError));
  });
  it("drops the request data Google errors carry, and its status, so the couple never reads Google's 403 or 429 as their own", async () => {
    const google = Object.assign(new Error("Quota exceeded"), { status: 429, config: { data: "SECRET SUMMARY" }, response: {} });
    await assert.rejects(guardTable(() => Promise.reject(google)), (e: Error & { status?: number }) => {
      assert.equal(e.status, undefined);
      assert.match(e.message, /429/);
      assert.ok(!("config" in e) && !("response" in e));
      return true;
    });
  });
});
