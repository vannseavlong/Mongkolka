import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { describe, it } from "node:test";
import express from "express";
import { ContactMessagesService } from "../contact-messages/contact-messages.service.js";
import { CONTACT_LIMITS, parseContactMessage } from "./public-contact.core.js";
import { publicContactRouter } from "./public-contact.routes.js";

const body = { name: "Dara", email: "dara@example.com", subject: "Hi", message: "Hello" };

describe("parseContactMessage", () => {
  it("trims, and leaves an empty subject out", () => {
    assert.deepEqual(parseContactMessage({ ...body, name: " Dara ", subject: "  " }), { ok: true, input: { ...body, subject: undefined } });
  });
  it("refuses missing fields and a bad email", () => {
    for (const bad of [undefined, {}, { ...body, name: " " }, { ...body, email: "nope" }, { ...body, message: 5 }]) {
      assert.equal(parseContactMessage(bad).ok, false, JSON.stringify(bad));
    }
  });
  it("accepts each field at its limit and refuses one character more", () => {
    const email = (n: number) => "a".repeat(n - "@example.com".length) + "@example.com";
    const at = (field: keyof typeof CONTACT_LIMITS, n: number) => ({ ...body, [field]: field === "email" ? email(n) : "x".repeat(n) });
    for (const field of Object.keys(CONTACT_LIMITS) as Array<keyof typeof CONTACT_LIMITS>) {
      assert.ok(parseContactMessage(at(field, CONTACT_LIMITS[field])).ok, field);
      assert.ok(!parseContactMessage(at(field, CONTACT_LIMITS[field] + 1)).ok, field);
    }
  });
});

describe("POST /contact", () => {
  it("saves 5 messages an hour from one visitor, then answers 429; invalid ones do not count", async (t) => {
    const submit = t.mock.method(ContactMessagesService, "submit", async () => ({}));
    const app = express().use(express.json(), publicContactRouter);
    const server = app.listen(0);
    try {
      const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/contact`;
      // A different forged address each time must not give a fresh allowance.
      let n = 0;
      const post = (data: unknown) =>
        fetch(url, {
          method: "POST",
          headers: { "content-type": "application/json", "x-forwarded-for": `198.51.100.${(n += 1)}` },
          body: JSON.stringify(data),
        }).then((r) => r.status);
      assert.equal(await post({ ...body, email: "nope" }), 400);
      for (let i = 0; i < 5; i += 1) assert.equal(await post(body), 201);
      assert.equal(await post(body), 429);
      assert.equal(submit.mock.callCount(), 5);
    } finally {
      server.close();
    }
  });
});
