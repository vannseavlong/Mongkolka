import { randomUUID } from "node:crypto";
import { KeyedLock } from "../../utils/keyed-lock.js";
import {
  DAY_MS,
  OPEN_REQUESTS_MAX,
  REQUESTS_PER_DAY,
  actionForStatus,
  fail,
  isOpen,
  isQuoteExpired,
  isSameQuote,
  isStatus,
  nextQuotedAt,
  plan,
  targetOf,
  toAdmin,
  toCouple,
  validateIntake,
  validateQuote,
  validateReason,
  validateTracking,
  type Action,
  type Failure,
  type Outcome,
  type ServiceRequestRow,
} from "./service-requests.core.js";
import type { ServiceRequestsModel } from "./service-requests.model.js";

/** The data layer the service needs; tests pass an in-memory one. */
export type ServiceRequestsModelPort = typeof ServiceRequestsModel;
export type CoupleServiceRequest = ReturnType<typeof toCouple>;
export type AdminServiceRequest = ReturnType<typeof toAdmin>;

type Row = ServiceRequestRow;
type Changes = Partial<Row>;

const byNewest = (a: Row, b: Row) => b.requested_at.localeCompare(a.requested_at);

export function createServiceRequestsService(model: ServiceRequestsModelPort, options: { rootDomain?: string } = {}) {
  // One API instance (see utils/keyed-lock): a lock per couple/request keeps check-then-write steps from racing.
  const locks = new KeyedLock();

  /** Loads a request under its lock, lets `change` decide, and writes what it returns (null: nothing to write). */
  function edit(requestId: string, coupleId: string | undefined, change: (row: Row) => Outcome<Changes | null>): Promise<Outcome<Row>> {
    return locks.run(`req:${requestId}`, async (): Promise<Outcome<Row>> => {
      const row = await model.findById(requestId);
      // A couple only ever sees its own requests: another couple's id looks like "not found".
      if (!row || (coupleId !== undefined && row.couple_id !== coupleId)) return fail("not_found", "Request not found");
      const result = change(row);
      if (!result.ok) return result;
      if (!result.value) return { ok: true, value: row };
      await model.update(requestId, result.value);
      return { ok: true, value: { ...row, ...result.value } };
    });
  }

  /** One status change. `check` sees repeats too; `data` only runs when the change is really made. */
  function transition(
    action: Action,
    requestId: string,
    opts: { coupleId?: string; check?: (row: Row, repeat: boolean) => Failure | null; data?: (row: Row) => Changes },
  ): Promise<Outcome<Row>> {
    return edit(requestId, opts.coupleId, (row) => {
      const step = plan(action, row.status);
      if (!step.ok) return step;
      const repeat = step.value === "repeat";
      const refused = opts.check?.(row, repeat);
      if (refused) return refused;
      return { ok: true, value: repeat ? null : { status: targetOf(action), ...opts.data?.(row) } };
    });
  }

  const forCouple = (r: Outcome<Row>): Outcome<CoupleServiceRequest> => (r.ok ? { ok: true, value: toCouple(r.value) } : r);
  const forAdmin = async (r: Outcome<Row>): Promise<Outcome<AdminServiceRequest>> =>
    r.ok ? { ok: true, value: toAdmin(r.value, await model.findCouple(r.value.couple_id)) } : r;

  return {
    async listForCouple(coupleId: string): Promise<CoupleServiceRequest[]> {
      return (await model.listByCouple(coupleId)).sort(byNewest).map(toCouple);
    },

    create(coupleId: string, userId: string, input: unknown, now = new Date()): Promise<Outcome<CoupleServiceRequest>> {
      const intake = validateIntake(input, options.rootDomain);
      if (!intake.ok) return Promise.resolve(intake);
      return locks.run(`couple:${coupleId}`, async (): Promise<Outcome<CoupleServiceRequest>> => {
        const couple = await model.findCouple(coupleId);
        if (!couple || couple.status !== "active") return fail("forbidden", "Your account is not active");
        // Both limits are counted from the stored rows, so a restart does not reset them.
        const rows = await model.listByCouple(coupleId);
        if (rows.filter(isOpen).length >= OPEN_REQUESTS_MAX) {
          return fail("conflict", `You already have ${OPEN_REQUESTS_MAX} open requests`);
        }
        const today = rows.filter((r) => Date.parse(r.requested_at) > now.getTime() - DAY_MS);
        if (today.length >= REQUESTS_PER_DAY) return fail("rate_limited", "Too many requests today. Try again tomorrow.");
        const row: Row = {
          request_id: randomUUID(),
          couple_id: coupleId,
          requested_by: userId,
          status: "received",
          requested_at: now.toISOString(),
          ...intake.value,
        };
        await model.create({ ...row });
        return { ok: true, value: toCouple(row) };
      });
    },

    /** `quotedAt` names the quote the couple saw, so a price changed meanwhile is never accepted by accident. */
    async accept(coupleId: string, requestId: string, quotedAt: unknown, now = new Date()): Promise<Outcome<CoupleServiceRequest>> {
      if (typeof quotedAt !== "string" || Number.isNaN(Date.parse(quotedAt))) return fail("invalid", "quoted_at is required");
      return forCouple(
        await transition("accept", requestId, {
          coupleId,
          check: (row, repeat) => {
            // Also on a repeat: "already accepted" must not confirm a quote other than the accepted one.
            if (!isSameQuote(quotedAt, row.quoted_at)) return fail("conflict", "The quote has changed. Please read the new one.", "quote_changed");
            if (!repeat && isQuoteExpired(row.quote_valid_until, now)) {
              return fail("conflict", "This quote has expired. Ask us for a new one.", "quote_expired");
            }
            return null;
          },
          data: () => ({ decided_at: now.toISOString() }),
        }),
      );
    },

    async decline(coupleId: string, requestId: string, reasonInput: unknown, now = new Date()): Promise<Outcome<CoupleServiceRequest>> {
      const reason = validateReason(reasonInput);
      if (!reason.ok) return reason;
      return forCouple(
        await transition("decline", requestId, {
          coupleId,
          data: () => ({ decided_at: now.toISOString(), closed_reason: reason.value, closed_by: "couple" }),
        }),
      );
    },

    async listForAdmin(status?: string): Promise<Outcome<AdminServiceRequest[]>> {
      if (status !== undefined && !isStatus(status)) return fail("invalid", "Unknown status");
      const [rows, couples] = await Promise.all([model.list(status), model.listCouples()]);
      const byId = new Map(couples.map((c) => [c.couple_id as string, c]));
      return { ok: true, value: rows.sort(byNewest).map((r) => toAdmin(r, byId.get(r.couple_id))) };
    },

    async saveQuote(requestId: string, input: unknown, now = new Date()): Promise<Outcome<AdminServiceRequest>> {
      const quote = validateQuote(input, now);
      if (!quote.ok) return quote;
      return forAdmin(
        await transition("quote", requestId, {
          // `quote` never plans a repeat (quoted is also a starting state), so saving again is always a new offer.
          data: (row) => ({ ...quote.value, quoted_at: nextQuotedAt(row.quoted_at, now) }),
        }),
      );
    },

    async setStatus(requestId: string, status: unknown, reasonInput: unknown, now = new Date()): Promise<Outcome<AdminServiceRequest>> {
      const action = actionForStatus(status);
      if (!action) return fail("invalid", "status must be reviewing, in_progress, delivered, closed or declined");
      const reason = validateReason(reasonInput);
      if (!reason.ok) return reason;
      return forAdmin(
        await transition(action, requestId, {
          check: (row, repeat) => {
            const needsReason = action === "decline" || (action === "close" && row.status !== "delivered");
            return !repeat && needsReason && !reason.value ? fail("invalid", "reason is required") : null;
          },
          data: () => {
            if (action === "decline") return { decided_at: now.toISOString(), closed_reason: reason.value, closed_by: "admin" };
            if (action === "close") return { closed_reason: reason.value, closed_by: "admin" };
            return {};
          },
        }),
      );
    },

    /** Bookkeeping only: allowed in every status, and takes the same lock because a write replaces the whole row. */
    async saveTracking(requestId: string, input: unknown): Promise<Outcome<AdminServiceRequest>> {
      const changes = validateTracking(input);
      if (!changes.ok) return changes;
      return forAdmin(await edit(requestId, undefined, () => ({ ok: true, value: changes.value as Changes })));
    },
  };
}
