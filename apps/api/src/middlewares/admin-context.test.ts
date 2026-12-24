import assert from "node:assert/strict";
import { test } from "node:test";
import { isAdminRemoved } from "./admin-context.middleware.js";

test("a deleted, demoted or deactivated admin is refused", () => {
  assert.equal(isAdminRemoved(null), true);
  assert.equal(isAdminRemoved({ role: "couple", status: "active" }), true);
  assert.equal(isAdminRemoved({ role: "admin", status: "inactive" }), true);
});
test("an admin who can sign in today keeps access", () => {
  for (const status of ["active", "pending", "", null]) assert.equal(isAdminRemoved({ role: "admin", status }), false);
});
