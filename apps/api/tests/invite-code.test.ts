import assert from "node:assert/strict";
import { test } from "node:test";
import { generateInviteCode, inviteNames, isInviteCode } from "../src/utils/invite-code.js";

test("generated codes pass the shape check and differ", () => {
  const codes = new Set(Array.from({ length: 200 }, generateInviteCode));
  assert.equal(codes.size, 200);
  for (const code of codes) assert.ok(isInviteCode(code));
});

test("shape check refuses anything else", () => {
  for (const bad of ["", "short", "ABCDEFGHJK", "abcdefghj0", "abcdefghjkm", "../etc/pw", 5, undefined]) assert.equal(isInviteCode(bad), false);
});

test("names: guest and plus-one, commas stripped, blanks dropped", () => {
  assert.equal(inviteNames({ name: "សុខា", plus_one: true, plus_one_name: "ដារ៉ា" }), "សុខា,ដារ៉ា");
  assert.equal(inviteNames({ name: "Chea", plus_one: false, plus_one_name: "X" }), "Chea");
  assert.equal(inviteNames({ name: " A, B ", plus_one: true, plus_one_name: " " }), "A  B");
});
