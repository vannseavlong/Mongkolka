import assert from "node:assert/strict";
import { test } from "node:test";
import { canSaveDomain, isSiteLive } from "./domain-rules";

test("only an active, published site is live", () => {
  assert.equal(isSiteLive({ status: "active", website_status: "published" }), true);
  assert.equal(isSiteLive({ status: "active", website_status: "draft" }), false);
  assert.equal(isSiteLive({ status: "suspended", website_status: "published" }), false);
});

test("save needs a new, non-empty value", () => {
  assert.equal(canSaveDomain("  ", null), false);
  assert.equal(canSaveDomain("name.com", "name.com"), false);
  assert.equal(canSaveDomain("name.com", null), true);
});
