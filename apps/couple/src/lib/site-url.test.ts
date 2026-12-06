import assert from "node:assert/strict";
import { test } from "node:test";
import { buildInviteLink, isPlainLinkName } from "./site-url";

test("English names stay readable in the link", () => {
  const link = buildInviteLink("vutha-sonita", { names: ["Guest 1", "Chea"] });
  assert.ok(link.endsWith("/vutha-sonita?name=Guest+1,Chea"));
  assert.equal(isPlainLinkName(["Guest 1", "Chea & Co"]), true);
});

test("Khmer names use the short code", () => {
  assert.equal(isPlainLinkName(["Chea", "សុខា"]), false);
  const link = buildInviteLink("vutha-sonita", { code: "k7f3q9xmpa" });
  assert.ok(link.endsWith("/vutha-sonita?g=k7f3q9xmpa"));
  assert.ok(link.length < 70);
});
