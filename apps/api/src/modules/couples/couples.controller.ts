import type { Request, Response } from "express";
import type { AuthedRequest } from "../../middlewares/auth.middleware.js";
import type { SetDomainError } from "./couple-domain.core.js";
import { CouplesService } from "./couples.service.js";

const DOMAIN_ERRORS: Record<SetDomainError, { status: number; message: string }> = {
  invalid_domain: { status: 400, message: "Enter a domain like name.com" },
  reserved_domain: { status: 400, message: "That address belongs to the platform" },
  domain_taken: { status: 409, message: "Another couple already uses this domain" },
  not_found: { status: 404, message: "Couple not found" },
};

export const CouplesController = {
  async setDomain(req: AuthedRequest, res: Response) {
    const result = await CouplesService.setDomain(
      req.user?.user_id as string,
      req.params.coupleId as string,
      req.body?.domain,
    );
    if (!result.ok) {
      const { status, message } = DOMAIN_ERRORS[result.error];
      res.status(status).json({ error: message, code: result.error });
      return;
    }
    res.json({ couple: result.couple });
  },

  async list(req: Request, res: Response) {
    const status = typeof req.query.status === "string" ? req.query.status : undefined;
    const couples = await CouplesService.listCouples(status);
    res.json({ couples });
  },

  async suspend(req: Request, res: Response) {
    const updated = await CouplesService.suspend(req.params.coupleId as string);
    if (!updated) {
      res.status(404).json({ error: "Couple not found" });
      return;
    }
    res.json({ couple: updated });
  },

  async reactivate(req: Request, res: Response) {
    const updated = await CouplesService.reactivate(req.params.coupleId as string);
    if (!updated) {
      res.status(404).json({ error: "Couple not found" });
      return;
    }
    res.json({ couple: updated });
  },
};
