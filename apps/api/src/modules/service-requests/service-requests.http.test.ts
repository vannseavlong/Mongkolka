import { after, before, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import express from "express";
import "express-async-errors";
import jwt from "jsonwebtoken";

/**
 * The real routes, guards, model and lsdb (its CRUD and read cache), on a fake Google Sheets API. This is what shows
 * how lsdb stores json, dates and cleared cells, and what happens while the table is missing. Nothing leaves the machine.
 */

// env.ts reads the environment when it is first imported, so set it before anything loads it.
process.env.JWT_SECRET = "service-requests-test";
process.env.ADMIN_SHEET_ID = "admin-sheet";

const { adapter } = await import("../../config/database.js");
const { adminApiRouter } = await import("../../routes/admin-api.routes.js");
const { coupleApiRouter } = await import("../../routes/couple-api.routes.js");
const serviceRequestsSchema = (await import("../../../schemas/admin/service_requests.js")).default;

const TABLE = "service_requests";
const tabs = new Map<string, string[][]>();

function tab(range: string) {
  const [name = "", cells = ""] = range.split("!");
  const rows = tabs.get(name);
  if (!rows) throw Object.assign(new Error(`Unable to parse range: ${range}`), { code: 400, status: 400, config: {}, response: { status: 400 } });
  return { rows, line: Number(cells.replace(/\D/g, "").slice(0, 6)) || 1 };
}
/** Like the real API: trailing empty cells are left out, and what comes back is a copy. */
const read = (range: string) =>
  tab(range).rows.map((r) => r.slice(0, r.findLastIndex((c) => c !== "") + 1));

const fakeSheets = {
  spreadsheets: {
    values: {
      get: async ({ range }: { range: string }) => ({ data: { values: read(range) } }),
      batchGet: async ({ ranges }: { ranges: string[] }) => ({ data: { valueRanges: ranges.map((r) => ({ values: read(r) })) } }),
      append: async ({ range, requestBody }: { range: string; requestBody: { values: string[][] } }) => {
        const { rows } = tab(range);
        rows.push(...requestBody.values);
        return { data: { updates: { updatedRange: `${range.split("!")[0]}!A${rows.length}:Z${rows.length}` } } };
      },
      update: async ({ range, requestBody }: { range: string; requestBody: { values: string[][] } }) => {
        const { rows, line } = tab(range);
        rows[line - 1] = requestBody.values[0]!;
        return { data: {} };
      },
    },
  },
};
const client = adapter.getClient() as unknown as { sheets: unknown; invalidateCache(sheet: string, tab: string): void };
client.sheets = fakeSheets;

function seed(name: string, rows: Record<string, string>[]) {
  const headers = ["_id", ...Object.keys(rows[0]!)];
  tabs.set(name, [headers, ...rows.map((r, i) => [`${name}-${i}`, ...Object.values(r)])]);
}
const syncTable = () => tabs.set(TABLE, [Object.keys(serviceRequestsSchema.columns)]);

let server: Server;
let base = "";
let run = 0;

before(async () => {
  const app = express();
  app.use(express.json());
  app.use("/admin/api", adminApiRouter);
  app.use("/couple/api", coupleApiRouter);
  server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
after(() => void server.close());

const ids = () => ({ partner: `p${run}`, helper: `h${run}`, other: `o${run}`, admin: `a${run}`, exAdmin: `x${run}` });

beforeEach(() => {
  run += 1; // new user ids for each test, so the per-minute limit of one test does not reach the next
  const u = ids();
  tabs.clear();
  const user = (user_id: string, role: string, status = "active") => ({ user_id, role, email: `${user_id}@test.local`, actor_sheet_id: "s", status });
  seed("users", [user(u.partner, "couple"), user(u.helper, "couple"), user(u.other, "couple"), user(u.admin, "admin"), user(u.exAdmin, "admin", "inactive")]);
  seed("couple_members", [
    { member_id: "m1", couple_id: "c1", user_id: u.partner, member_role: "partner", joined_at: "2026-01-01T00:00:00.000Z" },
    { member_id: "m2", couple_id: "c1", user_id: u.helper, member_role: "collaborator", joined_at: "2026-01-02T00:00:00.000Z" },
    { member_id: "m3", couple_id: "c2", user_id: u.other, member_role: "partner", joined_at: "2026-01-03T00:00:00.000Z" },
  ]);
  const couple = (couple_id: string) => ({ couple_id, actor_sheet_id: `s-${couple_id}`, partner1_name: "Dara", partner2_name: "Sophea", slug: couple_id, status: "active" });
  seed("couples", [couple("c1"), couple("c2")]);
  seed("contact_messages", [{ message_id: "cm1", name: "N", email: "n@test.local", message: "Hi", status: "new", submitted_at: "2026-01-01T00:00:00.000Z" }]);
  seed("assist_requests", [
    {
      request_id: "r1", couple_id: "c1", note: "Please help", status: "approved", requested_by: u.partner, requested_at: "2026-01-01T00:00:00.000Z",
      expires_at: new Date(Date.now() + 86_400_000).toISOString(),
    },
  ]);
  seed("assist_log", [{ log_id: "l1", request_id: "r1", couple_id: "c1", actor_id: u.partner, actor_role: "couple", action: "requested", method: "", path: "", at: "2026-01-01T00:00:00.000Z" }]);
  for (const name of [...tabs.keys(), TABLE]) client.invalidateCache("admin-sheet", name);
});

const token = (user_id: string, role: string, extra = {}) => jwt.sign({ user_id, role, ...extra }, "service-requests-test", { expiresIn: 60 });
const asPartner = () => token(ids().partner, "couple");
const asAdmin = () => token(ids().admin, "admin");

async function call(method: string, path: string, auth: string, body?: unknown) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: { authorization: `Bearer ${auth}`, ...(body !== undefined && { "content-type": "application/json" }) },
    ...(body !== undefined && { body: JSON.stringify(body) }),
  });
  return { status: res.status, body: (await res.json().catch(() => null)) as Record<string, never> & { request: Record<string, unknown>; requests: Record<string, unknown>[] } };
}
const COUPLE = "/couple/api/service-requests";
const ADMIN = "/admin/api/service-requests";
const INTAKE = { kind: "domain", summary: "=1+1 we want our own address", desired_domain: "https://www.Our-Day.com/", needed_by: "2099-03-01", reference_links: ["https://example.com/a,b"] };
const QUOTE = {
  quote_amount: 120.5, quote_annual_cost: 15, quote_scope: "Domain set-up", quote_timeline: "One week", quote_revisions: 0,
  quote_exclusions: "Email", quote_valid_until: "2099-01-31",
};

describe("while the table is not synced", () => {
  it("every service request route answers 503 not_ready and creates nothing", async () => {
    const calls: Array<[string, string, string, unknown?]> = [
      ["GET", COUPLE, asPartner()],
      ["POST", COUPLE, asPartner(), INTAKE],
      ["POST", `${COUPLE}/x/accept`, asPartner(), { quoted_at: "2026-01-01T00:00:00.000Z" }],
      ["POST", `${COUPLE}/x/decline`, asPartner(), {}],
      ["GET", ADMIN, asAdmin()],
      ["PUT", `${ADMIN}/x/quote`, asAdmin(), QUOTE],
      ["POST", `${ADMIN}/x/status`, asAdmin(), { status: "reviewing" }],
      ["PATCH", `${ADMIN}/x/tracking`, asAdmin(), { hours_spent: 1 }],
    ];
    for (const [method, path, auth, body] of calls) {
      const r = await call(method, path, auth, body);
      assert.deepEqual([r.status, (r.body as { code?: string }).code], [503, "not_ready"], `${method} ${path}`);
      assert.equal(typeof r.body.error, "string");
    }
    assert.equal(tabs.has(TABLE), false);
  });

  it("other routes that read the admin sheet still work, before and after a refused call", async () => {
    for (let i = 0; i < 2; i++) {
      assert.equal((await call("GET", "/admin/api/contact-messages", asAdmin())).status, 200);
      assert.equal((await call("GET", "/admin/api/assist-requests", asAdmin())).status, 200);
      assert.equal((await call("GET", "/couple/api/assist", asPartner())).status, 200);
      assert.equal((await call("GET", COUPLE, asPartner())).status, 503);
    }
  });

  it("works as soon as the table exists, without a restart", async () => {
    assert.equal((await call("GET", COUPLE, asPartner())).status, 503);
    syncTable();
    const r = await call("GET", COUPLE, asPartner());
    assert.deepEqual([r.status, r.body], [200, { requests: [] }]);
  });
});

describe("once the table is synced", () => {
  beforeEach(syncTable);

  it("round-trips json, dates, numbers and cleared cells through lsdb, and reads its own writes", async () => {
    const made = await call("POST", COUPLE, asPartner(), INTAKE);
    assert.equal(made.status, 201);
    const listed = (await call("GET", COUPLE, asPartner())).body.requests;
    assert.deepEqual(listed, [made.body.request], "the list right after a write shows exactly what the write returned");
    assert.deepEqual(
      [listed[0]!.summary, listed[0]!.reference_links, listed[0]!.needed_by, listed[0]!.desired_domain, listed[0]!.quote_amount],
      [INTAKE.summary, ["https://example.com/a,b"], "2099-03-01", "our-day.com", null],
    );
    const id = made.body.request.request_id as string;

    const first = await call("PUT", `${ADMIN}/${id}/quote`, asAdmin(), QUOTE);
    assert.equal(first.status, 200);
    let row = (await call("GET", ADMIN, asAdmin())).body.requests[0]!;
    assert.deepEqual(row, first.body.request);
    assert.deepEqual([row.quote_amount, row.quote_revisions, row.quote_valid_until, row.couple_name], [120.5, 0, "2099-01-31", "Dara & Sophea"]);

    const bare = { ...QUOTE, quote_annual_cost: undefined, quote_exclusions: undefined }; // undefined is left out of the JSON
    await call("PUT", `${ADMIN}/${id}/quote`, asAdmin(), bare);
    row = (await call("GET", ADMIN, asAdmin())).body.requests[0]!;
    assert.deepEqual([row.quote_annual_cost, row.quote_exclusions, row.quote_amount], [null, null, 120.5], "cells left out of the new quote are cleared");

    const stale = await call("POST", `${COUPLE}/${id}/accept`, asPartner(), { quoted_at: first.body.request.quoted_at });
    assert.deepEqual([stale.status, (stale.body as { code?: string }).code], [409, "quote_changed"]);
    const accepted = await call("POST", `${COUPLE}/${id}/accept`, asPartner(), { quoted_at: row.quoted_at });
    assert.deepEqual([accepted.status, accepted.body.request.status], [200, "accepted"]);

    const tracked = await call("PATCH", `${ADMIN}/${id}/tracking`, asAdmin(), { admin_note: "INTERNAL", amount_collected: 60.25 });
    assert.equal(tracked.status, 200);
    row = (await call("GET", `${ADMIN}?status=accepted`, asAdmin())).body.requests[0]!;
    assert.deepEqual([row.admin_note, row.amount_collected, row.hours_spent], ["INTERNAL", 60.25, null]);
    await call("PATCH", `${ADMIN}/${id}/tracking`, asAdmin(), { admin_note: null });
    assert.equal((await call("GET", ADMIN, asAdmin())).body.requests[0]!.admin_note, null);
    assert.ok(!("amount_collected" in (await call("GET", COUPLE, asPartner())).body.requests[0]!));
  });

  it("parallel tracking and status writes on one request do not undo each other", async () => {
    const id = (await call("POST", COUPLE, asPartner(), INTAKE)).body.request.request_id;
    await Promise.all([
      call("PATCH", `${ADMIN}/${id}/tracking`, asAdmin(), { hours_spent: 2 }),
      call("POST", `${ADMIN}/${id}/status`, asAdmin(), { status: "reviewing" }),
      call("PATCH", `${ADMIN}/${id}/tracking`, asAdmin(), { direct_cost: 3 }),
    ]);
    const row = (await call("GET", ADMIN, asAdmin())).body.requests[0]!;
    assert.deepEqual([row.hours_spent, row.status, row.direct_cost], [2, "reviewing", 3]);
  });

  it("collaborators and assisted-editing tokens can read but not act", async () => {
    const id = (await call("POST", COUPLE, asPartner(), INTAKE)).body.request.request_id;
    const assisted = token(ids().partner, "couple", { assist: { request_id: "r1", admin_id: ids().admin, couple_id: "c1" } });
    for (const auth of [token(ids().helper, "couple"), assisted]) {
      const list = await call("GET", COUPLE, auth);
      assert.deepEqual([list.status, list.body.requests.length], [200, 1]);
      assert.equal((await call("POST", COUPLE, auth, INTAKE)).status, 403);
      assert.equal((await call("POST", `${COUPLE}/${id}/accept`, auth, { quoted_at: "2026-01-01T00:00:00.000Z" })).status, 403);
      assert.equal((await call("POST", `${COUPLE}/${id}/decline`, auth, {})).status, 403);
    }
    assert.equal(tabs.get(TABLE)!.length, 2, "header and the partner's one request");
  });

  it("another couple gets 404, and only an active admin reaches the admin routes", async () => {
    const id = (await call("POST", COUPLE, asPartner(), INTAKE)).body.request.request_id;
    const other = token(ids().other, "couple");
    assert.deepEqual((await call("GET", COUPLE, other)).body.requests, []);
    assert.equal((await call("POST", `${COUPLE}/${id}/decline`, other, {})).status, 404);
    for (const auth of [asPartner(), token(ids().exAdmin, "admin")]) {
      assert.equal((await call("GET", ADMIN, auth)).status, 403);
      assert.equal((await call("PUT", `${ADMIN}/${id}/quote`, auth, QUOTE)).status, 403);
      assert.equal((await call("POST", `${ADMIN}/${id}/status`, auth, { status: "reviewing" })).status, 403);
      assert.equal((await call("PATCH", `${ADMIN}/${id}/tracking`, auth, { hours_spent: 1 })).status, 403);
    }
    assert.equal((await call("GET", COUPLE, "nonsense")).status, 401);
  });

  it("a suspended couple is out of the portal; a helper cannot remove the partner", async () => {
    assert.equal((await call("DELETE", "/couple/api/members/m1", token(ids().helper, "couple"))).status, 409);
    assert.equal(tabs.get("couple_members")!.length, 4);
    const couples = tabs.get("couples")!;
    const status = couples[0]!.indexOf("status");
    couples[1]![status] = "suspended";
    client.invalidateCache("admin-sheet", "couples");
    assert.equal((await call("GET", "/couple/api/members", asPartner())).status, 403);
    assert.equal((await call("GET", "/couple/api/members", token(ids().other, "couple"))).status, 200);
  });
});
