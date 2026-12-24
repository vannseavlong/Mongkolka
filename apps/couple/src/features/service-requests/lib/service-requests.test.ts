import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { toCreateBody, toServiceRequest, type ServiceRequestDto } from "../data/service-requests-api";
import { accessOf } from "./access";
import { actionMessage, isNotReady } from "./request-errors";
import { EMPTY_FORM, isHttpsUrl, parseLinks, requestFormErrors, toNewRequest } from "./request-form";
import { formatDay, quoteLines, requestView, todayInCambodia } from "./request-view";

const TODAY = "2027-01-15";
const SUMMARY = "A lotus pond cover";

const dto = (over: Partial<ServiceRequestDto> = {}): ServiceRequestDto => ({
  request_id: "r1",
  kind: "design",
  summary: SUMMARY,
  reference_links: [],
  desired_domain: null,
  needed_by: null,
  status: "received",
  requested_at: "2027-01-10T02:00:00.000Z",
  quote_amount: null,
  quote_annual_cost: null,
  quote_scope: null,
  quote_timeline: null,
  quote_revisions: null,
  quote_exclusions: null,
  quote_valid_until: null,
  quoted_at: null,
  decided_at: null,
  closed_reason: null,
  closed_by: null,
  ...over,
});
const quoted = (over: Partial<ServiceRequestDto> = {}) =>
  dto({ status: "quoted", quoted_at: "2027-01-12T03:04:05.678Z", quote_amount: 1250, quote_scope: "One cover", quote_timeline: "Two weeks", quote_revisions: 2, quote_valid_until: "2027-01-31", ...over });

const view = (d: ServiceRequestDto, today = TODAY) => requestView(toServiceRequest(d), today);

describe("requestFormErrors", () => {
  const form = (over = {}) => ({ ...EMPTY_FORM, summary: SUMMARY, ...over });
  it("counts the trimmed summary, 10 to 2000", () => {
    assert.ok(requestFormErrors("design", form({ summary: "   short    " }), TODAY).summary);
    assert.deepEqual(requestFormErrors("design", form({ summary: "x".repeat(10) }), TODAY), {});
    assert.deepEqual(requestFormErrors("design", form({ summary: "x".repeat(2000) }), TODAY), {});
    assert.ok(requestFormErrors("design", form({ summary: "x".repeat(2001) }), TODAY).summary);
  });
  it("takes up to 5 https links of 500 characters", () => {
    const link = (n: number) => `https://example.com/${"a".repeat(n - 20)}`;
    const ok = (links: string) => requestFormErrors("design", form({ links }), TODAY).links === undefined;
    assert.ok(ok(""));
    assert.ok(ok(Array(5).fill(link(30)).join("\n")));
    assert.ok(!ok(Array(6).fill(link(30)).join("\n")));
    assert.ok(ok(link(500)));
    assert.ok(!ok(link(501)));
    for (const bad of ["http://example.com", "javascript:alert(1)", "example.com", "https://"]) assert.ok(!ok(bad), bad);
  });
  it("needs a domain only for the domain form", () => {
    assert.equal(requestFormErrors("design", form(), TODAY).domain, undefined);
    const ok = (domain: string) => requestFormErrors("domain", form({ domain }), TODAY).domain === undefined;
    for (const good of ["our-names.com", " https://www.Our-Names.com/ ", "names.wedding", "សុខដារ៉ា.com"]) assert.ok(ok(good), good);
    for (const bad of ["", "  ", "ournames", "our names.com", "-names.com", "192.168.1.1", "a@b.com"]) assert.ok(!ok(bad), bad);
  });
  it("does not take a date that has passed", () => {
    assert.ok(requestFormErrors("design", form({ neededBy: "2027-01-14" }), TODAY).neededBy);
    assert.deepEqual(requestFormErrors("design", form({ neededBy: TODAY }), TODAY), {});
  });
});

describe("what is sent", () => {
  it("trims, and leaves out empty optional fields", () => {
    const body = toCreateBody(toNewRequest("design", { ...EMPTY_FORM, summary: `  ${SUMMARY} ` }));
    assert.deepEqual(body, { kind: "design", summary: SUMMARY });
  });
  it("sends only the fields of the chosen kind", () => {
    const values = { summary: SUMMARY, links: "https://example.com/a\n\n https://example.com/b", domain: " our-names.com ", neededBy: "2027-03-01" };
    assert.deepEqual(toCreateBody(toNewRequest("design", values)), {
      kind: "design",
      summary: SUMMARY,
      reference_links: ["https://example.com/a", "https://example.com/b"],
      needed_by: "2027-03-01",
    });
    assert.deepEqual(toCreateBody(toNewRequest("domain", values)), { kind: "domain", summary: SUMMARY, desired_domain: "our-names.com", needed_by: "2027-03-01" });
  });
  it("reads links one per line and only opens https ones", () => {
    assert.deepEqual(parseLinks("\n a \r\n b\n"), ["a", "b"]);
    assert.ok(isHttpsUrl("https://example.com/x"));
    assert.ok(!isHttpsUrl("javascript:alert(1)//https://"));
  });
});

describe("toServiceRequest", () => {
  it("has no quote until one was sent, and keeps the quote's time text unchanged", () => {
    assert.equal(toServiceRequest(dto()).quote, null);
    assert.equal(toServiceRequest(quoted()).quote?.version, "2027-01-12T03:04:05.678Z");
  });
  it("survives an unreadable time and empty text", () => {
    const r = toServiceRequest(dto({ requested_at: "nope", closed_reason: "" }));
    assert.equal(r.requestedAt, null);
    assert.equal(r.closedReason, null);
  });
});

describe("requestView", () => {
  it("follows the contract: accept only a quote, decline until accepted", () => {
    const allowed = (["received", "reviewing", "quoted", "accepted", "in_progress", "delivered", "closed", "declined"] as const).map((status) => {
      const v = view(quoted({ status }));
      return [status, v.canAccept, v.canDecline];
    });
    assert.deepEqual(allowed, [
      ["received", false, true],
      ["reviewing", false, true],
      ["quoted", true, true],
      ["accepted", false, false],
      ["in_progress", false, false],
      ["delivered", false, false],
      ["closed", false, false],
      ["declined", false, false],
    ]);
  });
  it("counts the last day, then the quote can only be declined", () => {
    assert.equal(view(quoted(), "2027-01-31").canAccept, true);
    const late = view(quoted(), "2027-02-01");
    assert.deepEqual([late.label, late.canAccept, late.canDecline], ["Quote expired", false, true]);
  });
  it("does not call an accepted quote expired later", () => {
    assert.equal(view(quoted({ status: "accepted" }), "2028-01-01").label, "Accepted");
  });
  it("says who ended it and what was ended", () => {
    assert.equal(view(quoted({ status: "declined", closed_by: "admin" })).label, "Not possible");
    assert.equal(view(quoted({ status: "declined", closed_by: "couple" })).label, "Quote declined");
    assert.equal(view(dto({ status: "declined", closed_by: "couple" })).label, "Withdrawn");
    assert.equal(view(dto()).declineKind, "request");
    assert.equal(view(quoted()).declineKind, "quote");
  });
});

describe("quoteLines", () => {
  const value = (d: ServiceRequestDto, label: string) => quoteLines(toServiceRequest(d))?.lines.find((l) => l.label === label)?.value;
  it("shows every part of the quote", () => {
    const q = quoteLines(toServiceRequest(quoted({ quote_annual_cost: 15.5, quote_exclusions: "Photos" })));
    assert.equal(q?.amount, "$1,250.00");
    assert.deepEqual(
      q?.lines.map((l) => l.value),
      ["$15.50 a year", "One cover", "Two weeks", "2", "Photos", "31 January 2027"],
    );
  });
  it("tells zero apart from not stated", () => {
    assert.equal(value(quoted({ quote_annual_cost: 0 }), "Cost each year"), "None");
    assert.equal(value(quoted(), "Cost each year"), "None listed");
    assert.equal(value(quoted({ quote_revisions: 0 }), "Rounds of changes"), "None");
    assert.equal(value(quoted({ quote_revisions: null }), "Rounds of changes"), "Not stated");
    assert.equal(quoteLines(toServiceRequest(quoted({ quote_amount: 0 })))?.amount, "$0.00");
  });
  it("is nothing without a quote", () => {
    assert.equal(quoteLines(toServiceRequest(dto())), null);
  });
});

describe("dates", () => {
  it("uses the Cambodian day", () => {
    assert.equal(todayInCambodia(new Date("2027-01-14T16:59:00Z")), "2027-01-14");
    assert.equal(todayInCambodia(new Date("2027-01-14T17:00:00Z")), "2027-01-15");
  });
  it("prints a day without shifting it, and leaves junk as it is", () => {
    assert.equal(formatDay("2027-01-07"), "7 January 2027");
    assert.equal(formatDay("soon"), "soon");
  });
});

describe("actionMessage", () => {
  it("explains a changed and an expired quote in plain words", () => {
    assert.match(actionMessage("accept", { status: 409, code: "quote_changed", message: "x" }), /updated this quote/);
    assert.match(actionMessage("accept", { status: 409, code: "quote_expired", message: "x" }), /last day has passed/);
  });
  it("covers the rest without showing server text for a server fault", () => {
    assert.match(actionMessage("accept", { status: 403, message: "forbidden" }), /Only the person who created/);
    assert.match(actionMessage("create", { status: null }), /internet/);
    assert.equal(actionMessage("create", { status: 409, message: "You have 3 open requests" }), "You have 3 open requests");
    assert.match(actionMessage("decline", { status: 409, message: "bad state" }), /changed after you opened it/);
    assert.doesNotMatch(actionMessage("create", { status: 500, message: "stack trace" }), /stack/);
  });
  it("only calls the service not ready on the agreed code", () => {
    assert.ok(isNotReady({ status: 503, code: "not_ready" }));
    assert.ok(!isNotReady({ status: 503 }));
  });
});

describe("accessOf", () => {
  const members = [
    { user_id: "p", member_role: "partner" },
    { user_id: "c", member_role: "collaborator" },
  ];
  const base = { assisting: false, userId: "p", members, membersFailed: false };
  it("tells partners, collaborators and a help session apart", () => {
    assert.equal(accessOf(base), "partner");
    assert.equal(accessOf({ ...base, userId: "c" }), "collaborator");
    assert.equal(accessOf({ ...base, assisting: true }), "assisting");
  });
  it("waits while loading, and leaves it to the API when the lookup fails", () => {
    assert.equal(accessOf({ ...base, members: null }), "checking");
    assert.equal(accessOf({ ...base, members: null, membersFailed: true }), "partner");
  });
});
