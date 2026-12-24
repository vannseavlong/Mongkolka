import type { Request, Response } from "express";
import { clientIp } from "../../utils/client-ip.js";
import { isInviteCode } from "../../utils/invite-code.js";
import { RateLimiter } from "../../utils/rate-limit.js";
import { PublicSiteService } from "./public-site.service.js";
import { parseRsvp } from "./rsvp.core.js";

// Per slug+IP. Generous enough for a family sharing one phone/Wi-Fi, tight enough that a
// script can't flood a couple's guest list or burn their Sheets write quota.
const RSVP_PER_IP_PER_HOUR = 20;
const rsvpLimiter = new RateLimiter(60 * 60 * 1000);
// Per IP first: made-up slugs would otherwise fill the limiter above, and a full limiter forgets everyone.
const RSVP_TRIES_PER_IP_PER_MINUTE = 60;
const rsvpTryLimiter = new RateLimiter(60 * 1000);
// Domain lookups: a browser asks once per page load on a custom domain.
const DOMAIN_LOOKUPS_PER_IP_PER_MINUTE = 60;
const domainLimiter = new RateLimiter(60 * 1000);
// Invitation-code lookups: one per opened invitation, so a family on one network is far below this.
const GUEST_LOOKUPS_PER_IP_PER_MINUTE = 60;
const guestLimiter = new RateLimiter(60 * 1000);
// Lower-case DNS hostname: dot-separated labels of 1-63 chars, no leading/trailing hyphen.
const HOSTNAME_PATTERN = /^(?=.{4,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/;

export const PublicSiteController = {
  async get(req: Request, res: Response) {
    const site = await PublicSiteService.getSite(req.params.slug as string);
    if (!site) {
      res.status(404).json({ error: "Site not found" });
      return;
    }
    res.json(site);
  },

  async byDomain(req: Request, res: Response) {
    if (!domainLimiter.hit(clientIp(req), DOMAIN_LOOKUPS_PER_IP_PER_MINUTE)) {
      res.status(429).json({ error: "rate_limited" });
      return;
    }
    const domain = String(req.params.domain ?? "").trim().toLowerCase().replace(/\.$/, "");
    // Hostname shape only; never look up arbitrary strings.
    if (!HOSTNAME_PATTERN.test(domain)) {
      res.status(404).json({ error: "Site not found" });
      return;
    }
    const slug = await PublicSiteService.slugForDomain(domain);
    if (!slug) {
      res.status(404).json({ error: "Site not found" });
      return;
    }
    res.json({ slug });
  },

  async guestByCode(req: Request, res: Response) {
    if (!guestLimiter.hit(clientIp(req), GUEST_LOOKUPS_PER_IP_PER_MINUTE)) {
      res.status(429).json({ error: "rate_limited" });
      return;
    }
    const code = req.params.code;
    // Shape only: never look up arbitrary strings.
    const names = isInviteCode(code) ? await PublicSiteService.guestNamesByCode(req.params.slug as string, code) : null;
    if (!names) {
      res.status(404).json({ error: "Guest not found" });
      return;
    }
    res.json({ name: names });
  },

  async submitRsvp(req: Request, res: Response) {
    const ip = clientIp(req);
    if (!rsvpTryLimiter.hit(ip, RSVP_TRIES_PER_IP_PER_MINUTE) || !rsvpLimiter.hit(`${req.params.slug}:${ip}`, RSVP_PER_IP_PER_HOUR)) {
      res.status(429).json({ error: "rate_limited" });
      return;
    }
    const parsed = parseRsvp(req.body);
    if (!parsed.ok) {
      res.status(400).json({ error: parsed.error });
      return;
    }
    const ok = await PublicSiteService.submitRsvp(req.params.slug as string, parsed.input);
    if (!ok) {
      res.status(404).json({ error: "Site not found" });
      return;
    }
    res.status(201).json({ ok: true });
  },
};
