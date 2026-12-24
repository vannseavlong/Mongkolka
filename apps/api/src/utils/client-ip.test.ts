import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { clientIp } from "./client-ip.js";

const PROXY = "10.0.0.1";
const req = (headers: Record<string, string>, ip: string | undefined = PROXY) => ({ headers, ip });

describe("clientIp", () => {
  it("uses Cloudflare's header on Render, for IPv4 and IPv6", () => {
    assert.equal(clientIp(req({ "cf-connecting-ip": "203.0.113.7" }), true), "203.0.113.7");
    for (const same of [" 2001:DB8::1 ", "2001:0db8:0:0:ffff:1:2:3"]) {
      assert.equal(clientIp(req({ "cf-connecting-ip": same }), true), "2001:db8:0:0::/64");
    }
  });
  it("falls back to the connection address when the header is missing or not one address", () => {
    for (const value of ["", "nonsense", "203.0.113.7, 198.51.100.1", "203.0.113.7:80", "999.1.1.1"]) {
      assert.equal(clientIp(req({ "cf-connecting-ip": value }), true), PROXY, value);
    }
    assert.equal(clientIp(req({}), true), PROXY);
  });
  it("ignores the header off Render, where the caller could have written it", () => {
    assert.equal(clientIp(req({ "cf-connecting-ip": "203.0.113.7" }), false), PROXY);
  });
  it("never uses X-Forwarded-For", () => {
    const forged = { "x-forwarded-for": "198.51.100.9" };
    assert.equal(clientIp(req(forged), true), PROXY);
    assert.equal(clientIp(req(forged), false), PROXY);
    assert.equal(clientIp(req({ ...forged, "cf-connecting-ip": "203.0.113.7" }), true), "203.0.113.7");
  });
  it("is a fixed key when the address is unknown", () => {
    assert.equal(clientIp({ headers: {}, ip: undefined }, true), "unknown");
  });
});
