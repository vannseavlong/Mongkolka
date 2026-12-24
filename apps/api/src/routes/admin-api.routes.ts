import { Router } from "express";
import { refuseRemovedAdmin } from "../middlewares/admin-context.middleware.js";
import { requireAuth, requireRole } from "../middlewares/auth.middleware.js";
import { overviewRouter } from "../modules/overview/overview.routes.js";
import { usersRouter } from "../modules/users/users.routes.js";
import { couplesRouter } from "../modules/couples/couples.routes.js";
import { vendorsRouter } from "../modules/vendors/vendors.routes.js";
import { vendorCategoriesRouter } from "../modules/vendor-categories/vendor-categories.routes.js";
import { siteTemplatesRouter } from "../modules/site-templates/site-templates.routes.js";
import { themesRouter } from "../modules/themes/themes.routes.js";
import { statsRouter } from "../modules/stats/stats.routes.js";
import { contactMessagesRouter } from "../modules/contact-messages/contact-messages.routes.js";
import { sectionComponentsRouter } from "../modules/section-components/section-components.routes.js";
import { platformSettingsRouter } from "../modules/platform-settings/platform-settings.routes.js";
import { adminAssistRouter } from "../modules/assist/assist.routes.js";
import { adminServiceRequestsRouter } from "../modules/service-requests/service-requests.routes.js";

export const adminApiRouter = Router();

adminApiRouter.use(requireAuth(), requireRole("admin"), refuseRemovedAdmin);

adminApiRouter.use(overviewRouter);
adminApiRouter.use(usersRouter);
adminApiRouter.use(couplesRouter);
adminApiRouter.use(vendorsRouter);
adminApiRouter.use(vendorCategoriesRouter);
adminApiRouter.use(siteTemplatesRouter);
adminApiRouter.use(themesRouter);
adminApiRouter.use(statsRouter);
adminApiRouter.use(contactMessagesRouter);
adminApiRouter.use(sectionComponentsRouter);
adminApiRouter.use(platformSettingsRouter);
adminApiRouter.use(adminAssistRouter);
adminApiRouter.use(adminServiceRequestsRouter);
