import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { needsDrive } from "./needs-drive";

describe("needsDrive", () => {
  it("blocks uploads only when Drive is offered and not working", () => {
    assert.ok(needsDrive({ available: true, state: "not_connected" }));
    assert.ok(needsDrive({ available: true, state: "needs_reconnect" }));
    assert.ok(!needsDrive({ available: true, state: "active" }));
    assert.ok(!needsDrive({ available: false, state: "not_connected" }));
    assert.ok(!needsDrive(null));
  });
});
