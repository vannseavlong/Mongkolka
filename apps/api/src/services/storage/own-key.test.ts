import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isOwnKey } from "./own-key.js";

describe("isOwnKey", () => {
  it("accepts the couple's own files only", () => {
    assert.ok(isOwnKey("c1", "couples/c1/assets/a.jpg"));
    for (const key of ["couples/c2/assets/a.jpg", "couples/c10/a.jpg", "couples/c1/../c2/a.jpg", "a.jpg", ""]) assert.ok(!isOwnKey("c1", key), key);
  });
});
