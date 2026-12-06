import assert from "node:assert/strict";
import { test } from "node:test";
import { buildInviteLink } from "./site-url";

test("the invitation link carries only the short code", () => {
  const link = buildInviteLink("vutha-sonita", "k7f3q9xmpa");
  assert.ok(link.endsWith("/vutha-sonita?g=k7f3q9xmpa"));
  assert.ok(link.length < 70);
});
