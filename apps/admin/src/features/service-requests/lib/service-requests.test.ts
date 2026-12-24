import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { ApiError } from "@/lib/api";
import { toServiceRequest, type RequestStatus, type ServiceRequestDto } from "../data/schema";
import { loadProblem } from "./load-state";
import { parseNumber } from "./number-field";
import { checkQuote, toQuoteDraft, type QuoteDraft } from "./quote-form";
import { actionsFor, formatMoney, isQuoteExpired, isSafeLink, reasonError, reasonRequired, resultOf } from "./request-rules";
import { checkTracking, toTrackingDraft } from "./tracking-form";

const TODAY = "2027-01-10";

const dto: ServiceRequestDto = {
  request_id: "r1", couple_id: "c1", couple_name: "A & B", couple_slug: "a-b", requested_by: "u1", kind: "design",
  summary: "Gold and green please", reference_links: ["https://x.test/a"], desired_domain: null, needed_by: "2027-03-01",
  status: "received", requested_at: "2027-01-05T03:00:00.000Z", quote_amount: null, quote_annual_cost: null, quote_scope: null,
  quote_timeline: null, quote_revisions: null, quote_exclusions: null, quote_valid_until: null, quoted_at: null, decided_at: null,
  closed_reason: null, closed_by: null, admin_note: null, hours_spent: null, direct_cost: null, amount_collected: null,
};

describe("actionsFor", () => {
  const allowed = (status: RequestStatus) => Object.entries(actionsFor(status)).filter(([, ok]) => ok).map(([name]) => name);
  it("offers exactly the moves of the contract", () => {
    assert.deepEqual(allowed("received"), ["startReview", "quote", "decline"]);
    assert.deepEqual(allowed("reviewing"), ["quote", "decline"]);
    assert.deepEqual(allowed("quoted"), ["quote", "decline"]);
    assert.deepEqual(allowed("accepted"), ["startWork", "close"]);
    assert.deepEqual(allowed("in_progress"), ["deliver", "close"]);
    assert.deepEqual(allowed("delivered"), ["startWork", "close"]);
    assert.deepEqual(allowed("closed"), []);
    assert.deepEqual(allowed("declined"), []);
  });
});

describe("reasons", () => {
  it("are needed for a decline and an early close, not after delivery", () => {
    assert.equal(reasonRequired("declined", "quoted"), true);
    assert.equal(reasonRequired("closed", "accepted"), true);
    assert.equal(reasonRequired("closed", "in_progress"), true);
    assert.equal(reasonRequired("closed", "delivered"), false);
  });
  it("cannot be blank when needed, or over 2000 characters", () => {
    assert.ok(reasonError("  ", true));
    assert.equal(reasonError("  ", false), null);
    assert.ok(reasonError("a".repeat(2001), false));
    assert.equal(reasonError("a".repeat(2000), true), null);
  });
});

describe("isSafeLink", () => {
  it("accepts https only", () => {
    assert.equal(isSafeLink("https://x.test/a?b=1"), true);
    for (const link of ["http://x.test", "javascript:alert(1)", " https://x.test", "//x.test", "https://", "data:text/html,x", ""]) {
      assert.equal(isSafeLink(link), false, link);
    }
  });
});

describe("money", () => {
  it("subtracts in cents and can be negative", () => {
    assert.equal(resultOf({ amountCollected: 0.3, directCost: 0.1 }), 0.2);
    assert.equal(resultOf({ amountCollected: null, directCost: 12.5 }), -12.5);
    assert.equal(resultOf({ amountCollected: 50, directCost: null }), 50);
    assert.equal(resultOf({ amountCollected: null, directCost: null }), null);
  });
  it("shows two decimals, or a dash when unknown", () => {
    assert.equal(formatMoney(1200.5), "$1,200.50");
    assert.equal(formatMoney(0), "$0.00");
    assert.equal(formatMoney(null), "—");
  });
});

describe("parseNumber", () => {
  it("reads plain amounts and refuses the rest", () => {
    assert.equal(parseNumber(" 120.5 ", 100).error !== null, true);
    assert.equal(parseNumber(" 99.55 ", 100).value, 99.55);
    assert.equal(parseNumber("", 100).error, null);
    for (const text of ["-1", "1.234", "1e3", "1,200", "abc", "."]) assert.ok(parseNumber(text, 100_000).error, text);
    assert.ok(parseNumber("1.5", 20, 0).error);
  });
});

describe("checkQuote", () => {
  const full: QuoteDraft = {
    amount: "150", annualCost: "", scope: " New cover ", timeline: "5 days", revisions: "2", exclusions: " ", validUntil: TODAY,
  };
  it("builds the quote, trimmed, with blank optional text as null", () => {
    assert.deepEqual(checkQuote(full, "design", TODAY), {
      errors: {},
      quote: { amount: 150, annualCost: null, scope: "New cover", timeline: "5 days", revisions: 2, exclusions: null, validUntil: TODAY },
    });
  });
  it("asks a domain quote for the yearly cost, and accepts 0", () => {
    assert.deepEqual(Object.keys(checkQuote(full, "domain", TODAY).errors), ["annualCost"]);
    assert.equal(checkQuote({ ...full, annualCost: "0" }, "domain", TODAY).quote?.annualCost, 0);
  });
  it("points at every missing field", () => {
    const { quote, errors } = checkQuote(toQuoteDraft(null), "domain", TODAY);
    assert.equal(quote, null);
    assert.deepEqual(Object.keys(errors), ["amount", "annualCost", "scope", "timeline", "revisions", "validUntil"]);
  });
  it("refuses a past day, too many revisions and too much money", () => {
    const { errors } = checkQuote({ ...full, validUntil: "2027-01-09", revisions: "21", amount: "100000.01" }, "design", TODAY);
    assert.deepEqual(Object.keys(errors), ["amount", "revisions", "validUntil"]);
  });
  it("round-trips a saved quote", () => {
    const { quote } = checkQuote(full, "design", TODAY);
    assert.deepEqual(checkQuote(toQuoteDraft(quote), "design", TODAY).quote, quote);
  });
  it("lets a quote run out only after its last day", () => {
    assert.equal(isQuoteExpired({ validUntil: TODAY }, TODAY), false);
    assert.equal(isQuoteExpired({ validUntil: "2027-01-09" }, TODAY), true);
  });
});

describe("checkTracking", () => {
  const saved = { adminNote: "ok", hoursSpent: 2, directCost: null, amountCollected: 0 };
  it("has nothing to save until something differs", () => {
    assert.equal(checkTracking(toTrackingDraft(saved), saved).canSave, false);
    assert.equal(checkTracking({ ...toTrackingDraft(saved), hoursSpent: "2.00" }, saved).canSave, false);
  });
  it("sends only the changes, with null for a cleared field", () => {
    const { changes, canSave } = checkTracking({ ...toTrackingDraft(saved), adminNote: " ", directCost: "9.5" }, saved);
    assert.deepEqual(changes, { adminNote: null, directCost: 9.5 });
    assert.equal(canSave, true);
  });
  it("blocks saving while a field is wrong", () => {
    const { errors, canSave } = checkTracking({ ...toTrackingDraft(saved), hoursSpent: "10001" }, saved);
    assert.deepEqual(Object.keys(errors), ["hoursSpent"]);
    assert.equal(canSave, false);
  });
});

describe("toServiceRequest", () => {
  it("has no quote until one was saved", () => {
    const request = toServiceRequest(dto);
    assert.equal(request.quote, null);
    assert.deepEqual([request.id, request.coupleName, request.neededBy], ["r1", "A & B", "2027-03-01"]);
  });
  it("keeps a price of 0 as a quote", () => {
    const request = toServiceRequest({ ...dto, status: "quoted", quote_amount: 0, quoted_at: "2027-01-06T00:00:00.000Z", quote_valid_until: TODAY });
    assert.equal(request.quote?.amount, 0);
    assert.equal(request.quote?.validUntil, TODAY);
  });
});

describe("loadProblem", () => {
  it("tells a table that is not synced from other failures", () => {
    assert.equal(loadProblem(undefined), null);
    assert.deepEqual(loadProblem(new ApiError("x", 503, "not_ready")), { kind: "not_ready" });
    assert.equal(loadProblem(new ApiError("x", 503))?.kind, "failed");
    assert.equal(loadProblem(new ApiError("x", 403))?.kind, "forbidden");
    assert.equal(loadProblem(new TypeError("fetch failed"))?.kind, "failed");
  });
});
