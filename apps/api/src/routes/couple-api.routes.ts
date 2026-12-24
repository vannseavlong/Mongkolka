import { Router } from "express";
import { coupleSessionRouter } from "../modules/couple-session/couple-session.routes.js";
import { coupleOverviewRouter } from "../modules/couple-overview/couple-overview.routes.js";
import { coupleProfileRouter } from "../modules/couple-profile/couple-profile.routes.js";
import { coupleMembersRouter } from "../modules/couple-members/couple-members.routes.js";
import { coupleGuestsRouter } from "../modules/couple-guests/couple-guests.routes.js";
import { coupleBudgetRouter } from "../modules/couple-budget/couple-budget.routes.js";
import { coupleChecklistRouter } from "../modules/couple-checklist/couple-checklist.routes.js";
import { coupleMilestonesRouter } from "../modules/couple-milestones/couple-milestones.routes.js";
import { coupleGuestPhotosRouter } from "../modules/guest-photos/guest-photos.routes.js";
import { coupleGuestWishesRouter } from "../modules/guest-wishes/guest-wishes.routes.js";
import { coupleWebsiteRouter } from "../modules/couple-website/couple-website.routes.js";
import { coupleDriveCallbackRouter, coupleDriveRouter } from "../modules/couple-drive/couple-drive.routes.js";
import { websiteAssetsRouter } from "../modules/website-assets/website-assets.routes.js";
import { coupleAssistRouter } from "../modules/assist/assist.routes.js";
import { coupleServiceRequestsRouter } from "../modules/service-requests/service-requests.routes.js";

export const coupleApiRouter = Router();

// First, on purpose: Google's redirect has no login token (see couple-drive.routes.ts).
coupleApiRouter.use(coupleDriveCallbackRouter);
coupleApiRouter.use(coupleSessionRouter);
coupleApiRouter.use(coupleOverviewRouter);
coupleApiRouter.use(coupleProfileRouter);
coupleApiRouter.use(coupleMembersRouter);
coupleApiRouter.use(coupleGuestsRouter);
coupleApiRouter.use(coupleBudgetRouter);
coupleApiRouter.use(coupleChecklistRouter);
coupleApiRouter.use(coupleMilestonesRouter);
coupleApiRouter.use(coupleWebsiteRouter);
coupleApiRouter.use(websiteAssetsRouter);
coupleApiRouter.use(coupleDriveRouter);
coupleApiRouter.use(coupleGuestPhotosRouter);
coupleApiRouter.use(coupleGuestWishesRouter);
coupleApiRouter.use(coupleAssistRouter);
coupleApiRouter.use(coupleServiceRequestsRouter);
