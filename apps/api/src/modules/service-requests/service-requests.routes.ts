import { Router } from "express";
import { requireActiveAdmin } from "../../middlewares/admin-context.middleware.js";
import { requireAuth, requireRole } from "../../middlewares/auth.middleware.js";
import { requireActiveCouple } from "../../middlewares/couple-context.middleware.js";
import { createAssistRateLimit, requirePartner } from "../assist/assist.guard.js";
import { AdminServiceRequestsController, CoupleServiceRequestsController } from "./service-requests.controller.js";

/** Mounted under /couple/api. Assisted-editing tokens may only read (POLICY in modules/assist/assist.session.core.ts). */
export const coupleServiceRequestsRouter = Router();
coupleServiceRequestsRouter.use(
  "/service-requests",
  requireAuth({ allowAssist: true }),
  requireRole("couple"),
  createAssistRateLimit(),
  requireActiveCouple,
);
coupleServiceRequestsRouter.get("/service-requests", CoupleServiceRequestsController.list);
// Asking for paid work and answering a price is a partner's decision; a collaborator may only read.
coupleServiceRequestsRouter.post("/service-requests", requirePartner, CoupleServiceRequestsController.create);
coupleServiceRequestsRouter.post("/service-requests/:requestId/accept", requirePartner, CoupleServiceRequestsController.accept);
coupleServiceRequestsRouter.post("/service-requests/:requestId/decline", requirePartner, CoupleServiceRequestsController.decline);

/** Mounted under /admin/api, after the admin role check in routes/admin-api.routes.ts. */
export const adminServiceRequestsRouter = Router();
// The limit comes first: a request refused for volume never reaches the sheet reads.
const adminGuard = [createAssistRateLimit(), requireActiveAdmin];
adminServiceRequestsRouter.get("/service-requests", ...adminGuard, AdminServiceRequestsController.list);
adminServiceRequestsRouter.put("/service-requests/:requestId/quote", ...adminGuard, AdminServiceRequestsController.quote);
adminServiceRequestsRouter.post("/service-requests/:requestId/status", ...adminGuard, AdminServiceRequestsController.status);
adminServiceRequestsRouter.patch("/service-requests/:requestId/tracking", ...adminGuard, AdminServiceRequestsController.tracking);
