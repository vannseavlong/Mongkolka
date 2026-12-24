"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@mongkolka/ui/dialog";
import { toDateValue } from "@mongkolka/ui/date-picker";
import type { ServiceRequest } from "../data/schema";
import { actionsFor, KIND_LABEL, reasonRequired } from "../lib/request-rules";
import type { TrackingDraft } from "../lib/tracking-form";
import { formatMoment } from "./format-date";
import { QuoteForm } from "./quote-form";
import { QuoteSummary } from "./quote-summary";
import { ReasonForm } from "./reason-form";
import { RequestActionsBar } from "./request-actions-bar";
import { RequestFacts } from "./request-facts";
import { useRequests } from "./requests-provider";
import { StatusBadge } from "./status-badge";
import { TrackingForm } from "./tracking-form";

export type PanelView = "detail" | "quote" | "decline" | "close";

/** The one dialog of this screen. Its forms replace the detail inside it, so dialogs never stack. */
export function RequestDialog({ requests }: { requests: ServiceRequest[] }) {
  const { openId } = useRequests();
  const request = requests.find((r) => r.id === openId);
  return request ? <RequestPanel key={request.id} request={request} /> : null;
}

function RequestPanel({ request }: { request: ServiceRequest }) {
  const { actions, setOpenId } = useRequests();
  const [asked, setView] = useState<PanelView>("detail");
  // Kept here so a half-typed record survives a visit to the quote form.
  const [typedRecord, setTypedRecord] = useState<Partial<TrackingDraft>>({});
  // The request can change while a form is open; a form that no longer applies gives way to the detail.
  const can = actionsFor(request.status);
  const view = asked !== "detail" && can[asked] ? asked : "detail";
  const today = toDateValue(new Date());
  const back = () => setView("detail");

  async function finish(work: Promise<boolean>) {
    // Stays open on failure so nothing typed is lost.
    if (await work) back();
  }

  return (
    <Dialog open onOpenChange={(next) => !next && !actions.busy && setOpenId(null)}>
      <DialogContent
        className="flex max-h-[90dvh] flex-col p-4 outline-none sm:max-w-2xl sm:p-6"
        // Start at the top: focusing the first field would scroll past the request and open a phone's keyboard.
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          (event.currentTarget as HTMLElement).focus();
        }}
        // A stray tap outside must not throw away typed text.
        onInteractOutside={(event) => event.preventDefault()}
      >
        <DialogHeader className="pe-10 text-left">
          <DialogTitle className="leading-tight [overflow-wrap:anywhere]">{request.coupleName}</DialogTitle>
          <DialogDescription className="flex flex-wrap items-center gap-2" asChild>
            <div>
              <StatusBadge status={request.status} />
              <span>
                {KIND_LABEL[request.kind]}, asked {formatMoment(request.requestedAt)}
              </span>
            </div>
          </DialogDescription>
        </DialogHeader>

        <div key={view} className="-mx-1 flex min-h-0 flex-col gap-6 overflow-y-auto px-1 pb-1">
          {view === "detail" && (
            <>
              <RequestFacts request={request} />
              <RequestActionsBar request={request} busy={actions.busy} onMove={(to) => void actions.move(request.id, to)} onOpen={setView} />
              {request.quote && <QuoteSummary quote={request.quote} status={request.status} quotedAt={request.quotedAt} today={today} />}
              <TrackingForm
                saved={request.tracking}
                typed={typedRecord}
                busy={actions.busy}
                onType={setTypedRecord}
                onSave={async (changes) => {
                  if (await actions.track(request.id, changes)) setTypedRecord({});
                }}
              />
            </>
          )}
          {view === "quote" && (
            <QuoteForm
              kind={request.kind}
              quote={request.quote}
              today={today}
              busy={actions.busy}
              onCancel={back}
              onSave={(quote) => void finish(actions.quote(request.id, quote))}
            />
          )}
          {view === "decline" && (
            <ReasonForm
              title="Decline this request?"
              description="The couple can send a new request later."
              submitLabel="Decline"
              required={reasonRequired("declined", request.status)}
              busy={actions.busy}
              onCancel={back}
              onSubmit={(reason) => void finish(actions.move(request.id, "declined", reason))}
            />
          )}
          {view === "close" && (
            <ReasonForm
              title="Close this request?"
              description="A closed request cannot be opened again."
              submitLabel="Close request"
              required={reasonRequired("closed", request.status)}
              busy={actions.busy}
              onCancel={back}
              onSubmit={(reason) => void finish(actions.move(request.id, "closed", reason))}
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
