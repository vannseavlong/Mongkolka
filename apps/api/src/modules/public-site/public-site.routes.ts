import { Router } from "express";
import { PublicSiteController } from "./public-site.controller.js";

export const publicSiteRouter = Router();

publicSiteRouter.get("/site-by-domain/:domain", PublicSiteController.byDomain);
publicSiteRouter.get("/site/:slug", PublicSiteController.get);
publicSiteRouter.get("/site/:slug/guest/:code", PublicSiteController.guestByCode);
publicSiteRouter.post("/site/:slug/rsvp", PublicSiteController.submitRsvp);
