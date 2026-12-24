import type { Response } from "express";
import type { AuthedRequest } from "../../middlewares/auth.middleware.js";
import type { CoupleRequest } from "../../middlewares/couple-context.middleware.js";
import type { FailureKind, Outcome } from "./service-requests.core.js";
import { TableNotReadyError } from "./service-requests.errors.js";
import { ServiceRequestsService } from "./service-requests.instance.js";

const STATUS: Record<FailureKind, number> = { invalid: 400, forbidden: 403, not_found: 404, conflict: 409, rate_limited: 429 };

function send<T>(res: Response, result: Outcome<T>, key = "request", status = 200) {
  if (result.ok) res.status(status).json({ [key]: result.value });
  else res.status(STATUS[result.kind]).json({ error: result.message, ...(result.code && { code: result.code }) });
}

/** Until the owner syncs the table, these routes (and only these) answer 503 instead of a confusing 400. */
function whenReady<R extends AuthedRequest>(handler: (req: R, res: Response) => Promise<void>) {
  return async (req: R, res: Response) => {
    try {
      await handler(req, res);
    } catch (err) {
      if (!(err instanceof TableNotReadyError)) throw err;
      res.status(503).json({ error: "Service requests are not available yet", code: "not_ready" });
    }
  };
}

const coupleId = (req: CoupleRequest) => req.coupleId as string;
const requestId = (req: AuthedRequest) => req.params.requestId as string;

export const CoupleServiceRequestsController = {
  list: whenReady(async (req: CoupleRequest, res) => {
    res.json({ requests: await ServiceRequestsService.listForCouple(coupleId(req)) });
  }),
  create: whenReady(async (req: CoupleRequest, res) => {
    send(res, await ServiceRequestsService.create(coupleId(req), req.user?.user_id as string, req.body), "request", 201);
  }),
  accept: whenReady(async (req: CoupleRequest, res) => {
    send(res, await ServiceRequestsService.accept(coupleId(req), requestId(req), req.body?.quoted_at));
  }),
  decline: whenReady(async (req: CoupleRequest, res) => {
    send(res, await ServiceRequestsService.decline(coupleId(req), requestId(req), req.body?.reason));
  }),
};

export const AdminServiceRequestsController = {
  list: whenReady(async (req, res) => {
    const { status } = req.query;
    send(res, await ServiceRequestsService.listForAdmin(typeof status === "string" && status ? status : undefined), "requests");
  }),
  quote: whenReady(async (req, res) => {
    send(res, await ServiceRequestsService.saveQuote(requestId(req), req.body));
  }),
  status: whenReady(async (req, res) => {
    send(res, await ServiceRequestsService.setStatus(requestId(req), req.body?.status, req.body?.reason));
  }),
  tracking: whenReady(async (req, res) => {
    send(res, await ServiceRequestsService.saveTracking(requestId(req), req.body));
  }),
};
