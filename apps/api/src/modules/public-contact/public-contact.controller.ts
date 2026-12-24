import type { Request, Response } from "express";
import { clientIp } from "../../utils/client-ip.js";
import { RateLimiter } from "../../utils/rate-limit.js";
import { ContactMessagesService } from "../contact-messages/contact-messages.service.js";
import { parseContactMessage } from "./public-contact.core.js";

// Every message is a write to the admin sheet, whose quota all couples share.
const MESSAGES_PER_IP_PER_HOUR = 5;
const contactLimiter = new RateLimiter(60 * 60 * 1000);

export const PublicContactController = {
  async submit(req: Request, res: Response) {
    const parsed = parseContactMessage(req.body);
    if (!parsed.ok) {
      res.status(400).json({ error: parsed.error });
      return;
    }
    // After validation, so a typo does not use up the visitor's allowance; a refused message costs no write.
    if (!contactLimiter.hit(clientIp(req), MESSAGES_PER_IP_PER_HOUR)) {
      res.status(429).json({ error: "rate_limited" });
      return;
    }

    await ContactMessagesService.submit(parsed.input);
    res.status(201).json({ ok: true });
  },
};
