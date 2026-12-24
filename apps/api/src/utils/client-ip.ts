import { isIP } from "node:net";
import type { Request } from "express";
import { env } from "../config/env.js";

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
    if (typeof header === "string" && isIP(header.trim())) return header.trim().toLowerCase();
  }
  return req.ip ?? "unknown";
}
