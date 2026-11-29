import assert from "node:assert/strict";
import { test } from "node:test";
import { checkDomain, normalizeDomain } from "../../utils/domain.js";
import { createCoupleDomain } from "./couple-domain.core.js";

function setup() {
  const rows: Record<string, unknown>[] = [
    { couple_id: "a", custom_domain: null },
    { couple_id: "b", custom_domain: null },
  ];
  const logs: string[] = [];
  let writes = 0;
  const find = (key: string, value: string) => rows.find((r) => r[key] === value) ?? null;
  const setDomain = createCoupleDomain(
    {
      findById: async (id) => find("couple_id", id),
      findByDomain: async (d) => find("custom_domain", d),
      setDomain: async (id, d) => {
        writes += 1;
        find("couple_id", id)!.custom_domain = d;
      },
    },
    (line) => logs.push(line),
  );
  return { setDomain, rows, logs, writes: () => writes };
}

test("normalizes what an admin pastes", () => {
  assert.equal(normalizeDomain("  HTTPS://www.Vutha-Sonita.com./?name=x "), "vutha-sonita.com");
  assert.equal(normalizeDomain("wedding.example.com.kh"), "wedding.example.com.kh");
});

test("refuses bad shapes and platform hosts", () => {
  for (const bad of ["", "com", "a b.com", "-a.com", "1.2.3.4", "name_.com", "user@name.com", "name.com:8080"]) {
    assert.equal(checkDomain(normalizeDomain(bad)), "invalid_domain", bad);
  }
  for (const own of ["mongkolka.web.app", "x.firebaseapp.com", "localhost", "a.localhost"]) {
    assert.equal(checkDomain(own), "reserved_domain", own);
  }
  assert.equal(checkDomain("xn--e1afmkfd.xn--p1ai"), "ok");
});

test("reserves the platform domain, caps input and converts non-Latin names", () => {
  for (const own of ["mongkolka.com", "vutha.mongkolka.com"]) {
    assert.equal(checkDomain(own, "Mongkolka.com:443"), "reserved_domain", own);
  }
  assert.equal(checkDomain("notmongkolka.com", "mongkolka.com"), "ok");
  assert.equal(normalizeDomain(`${"/".repeat(99000)}\na`), "");
  assert.equal(normalizeDomain("https://Café.com/"), "xn--caf-dma.com");
  assert.equal(normalizeDomain("ｗｗｗ.name.com"), "name.com");
  assert.equal(normalizeDomain("www。name。com。"), "name.com");
});

test("sets, repeats without writing, and removes", async () => {
  const { setDomain, rows, logs, writes } = setup();
  const set = await setDomain("admin1", "a", "https://www.Name.com/");
  assert.equal(set.ok && set.couple.custom_domain, "name.com");
  assert.equal((await setDomain("admin1", "a", "name.com")).ok, true);
  assert.equal(writes(), 1);
  assert.equal((await setDomain("admin1", "a", null)).ok, true);
  assert.equal(rows[0]!.custom_domain, null);
  assert.equal(logs.length, 2);
  assert.match(logs[1]!, /admin=admin1 couple=a from=name\.com to=-/);
});

test("a domain belongs to one couple", async () => {
  const { setDomain, rows } = setup();
  const [first, second] = await Promise.all([setDomain("x", "a", "name.com"), setDomain("x", "b", "www.name.com")]);
  assert.equal(first.ok, true);
  assert.deepEqual(second, { ok: false, error: "domain_taken" });
  assert.equal(rows[1]!.custom_domain, null);
});

test("couples without a domain never collide", async () => {
  const { setDomain } = setup();
  assert.equal((await setDomain("x", "a", null)).ok, true);
  assert.equal((await setDomain("x", "b", null)).ok, true);
});

test("rejects unknown couples and non-string input", async () => {
  const { setDomain, writes } = setup();
  assert.deepEqual(await setDomain("x", "nope", "name.com"), { ok: false, error: "not_found" });
  for (const input of [undefined, 5, "", {}]) {
    assert.deepEqual(await setDomain("x", "a", input), { ok: false, error: "invalid_domain" });
  }
  assert.equal(writes(), 0);
});
