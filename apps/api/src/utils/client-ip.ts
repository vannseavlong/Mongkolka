import { isIP, isIPv6 } from "node:net";
import type { Request } from "express";
import { env } from "../config/env.js";

/** One home or phone gets a whole /64 of IPv6 addresses, so those count as one visitor. */
function networkOf(ip: string): string {
  // "::ffff:1.2.3.4" is an IPv4 address in IPv6 clothes.
  if (!isIPv6(ip) || ip.includes(".")) return ip;
  const [head = "", tail] = ip.split("::");
  const left = head ? head.split(":") : [];
  const right = tail ? tail.split(":") : [];
  const groups = tail === undefined ? left : [...left, ...Array<string>(8 - left.length - right.length).fill("0"), ...right];
  return `${groups.slice(0, 4).map((g) => parseInt(g, 16).toString(16)).join(":")}::/64`;
}

/**
 * The visitor's address, used as the key of every per-visitor limit.
 *
 * On Render every request arrives through a proxy, so `req.ip` is the proxy's address and all visitors would share
 * one allowance. Cloudflare, in front of Render, sets `CF-Connecting-IP` itself and overwrites whatever the caller
 * sent. `X-Forwarded-For` is never read: callers can add their own entries and get a fresh allowance per request.
 *
 * Off Render nothing overwrites that header, so it could be forged and is ignored too.
 */
export function clientIp(req: Pick<Request, "headers" | "ip">, onRender = env.ON_RENDER): string {
  if (onRender) {
    const header = req.headers["cf-connecting-ip"];
    // isIP also refuses a repeated header, which Node joins as "a, b".
    if (typeof header === "string" && isIP(header.trim())) return networkOf(header.trim().toLowerCase());
  }
  return req.ip ?? "unknown";
}
