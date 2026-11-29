import { Router } from "express";
import { requireActiveAdmin } from "../../middlewares/admin-context.middleware.js";
import { CouplesController } from "./couples.controller.js";

export const couplesRouter = Router();

couplesRouter.get("/couples", CouplesController.list);
couplesRouter.put("/couples/:coupleId/domain", requireActiveAdmin, CouplesController.setDomain);
couplesRouter.post("/couples/:coupleId/suspend", CouplesController.suspend);
couplesRouter.post("/couples/:coupleId/reactivate", CouplesController.reactivate);
