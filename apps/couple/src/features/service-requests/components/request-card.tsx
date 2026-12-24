"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Badge } from "@mongkolka/ui/badge";
import { Button } from "@mongkolka/ui/button";
import { Card, CardContent } from "@mongkolka/ui/card";
import type { ServiceRequest } from "../data/service-requests-api";
import { isHttpsUrl } from "../lib/request-form";
import { formatDay, KIND_LABEL, quoteLines, requestView, type Tone } from "../lib/request-view";
import { AcceptDialog } from "./accept-dialog";
import { DeclineDialog } from "./decline-dialog";

const BADGE: Record<Tone, "default" | "secondary" | "outline"> = { waiting: "secondary", action: "default", good: "default", ended: "outline" };

/** The buttons are below a long quote, so on a phone a message above it would appear off screen. */
const bringIntoView = (el: HTMLElement | null) => el?.scrollIntoView({ block: "center" });

interface RequestCardProps {
  request: ServiceRequest;
  today: string;
  readOnly: boolean;
  /** What is being sent for this request right now. */
  busy: "accept" | "decline" | null;
  /** True while anything at all is being sent, so nothing else can start. */
  locked: boolean;
  error: string | null;
  onAccept: (quoteVersion: string) => Promise<boolean>;
  onDecline: (reason: string) => Promise<boolean>;
}

export function RequestCard({ request, today, readOnly, busy, locked, error, onAccept, onDecline }: RequestCardProps) {
  const [asking, setAsking] = useState<"accept" | "decline" | null>(null);
  const view = requestView(request, today);
  const quote = quoteLines(request);
  const declineLabel = view.declineKind === "quote" ? "Decline quote" : "Withdraw request";

  return (
    <Card>
      <CardContent className="flex min-w-0 flex-col gap-4 pt-6">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h3 className="font-medium">{KIND_LABEL[request.kind]}</h3>
          <Badge variant={BADGE[view.tone]}>{view.label}</Badge>
        </div>
        <p className="text-sm">{view.text}</p>
        {request.closedReason && (
          <p className="text-sm whitespace-pre-line text-muted-foreground [overflow-wrap:anywhere]">
            {request.closedBy === "couple" ? "Your reason" : "Reason"}: {request.closedReason}
          </p>
        )}

        {error && !(asking === "decline" && view.canDecline) && (
          <p ref={bringIntoView} role="alert" className="rounded-lg border border-destructive/40 p-3 text-sm text-destructive">
            {error}
          </p>
        )}

        {quote && (
          <section aria-label="Quote" className="rounded-lg border bg-muted/40 p-4">
            <p className="text-sm text-muted-foreground">Price</p>
            <p className="text-2xl font-semibold tracking-tight">{quote.amount}</p>
            <dl className="mt-3 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-[9rem_minmax(0,1fr)]">
              {quote.lines.map(({ label, value }) => (
                <div key={label} className="min-w-0 sm:contents">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="whitespace-pre-line [overflow-wrap:anywhere]">{value}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        <RequestDetails request={request} />

        {!readOnly && (view.canAccept || view.canDecline) && (
          <div className="flex flex-col gap-2 sm:flex-row">
            {view.canAccept && (
              <Button disabled={locked} onClick={() => setAsking("accept")} className="w-full sm:w-auto">
                {busy === "accept" && <Loader2 className="size-4 animate-spin" aria-hidden />} Accept quote
              </Button>
            )}
            {view.canDecline && (
              <Button variant="outline" disabled={locked} onClick={() => setAsking("decline")} className="w-full sm:w-auto">
                {declineLabel}
              </Button>
            )}
          </div>
        )}
      </CardContent>

      {request.quote && quote && (
        <AcceptDialog
          open={asking === "accept" && view.canAccept}
          price={quote.amount}
          yearly={request.quote.annualCost}
          onOpenChange={(open) => setAsking(open ? "accept" : null)}
          onConfirm={() => void onAccept(request.quote!.version)}
        />
      )}
      <DeclineDialog
        open={asking === "decline" && view.canDecline}
        kind={view.declineKind}
        busy={busy === "decline"}
        error={error}
        onClose={() => setAsking(null)}
        onSubmit={onDecline}
      />
    </Card>
  );
}

/** What the couple asked for, in their own words. */
function RequestDetails({ request }: { request: ServiceRequest }) {
  return (
    <section aria-label="What you asked for" className="min-w-0 space-y-1.5 text-sm">
      <p className="text-sm text-muted-foreground">
        What you asked for
        {request.requestedAt && <> on {request.requestedAt.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</>}
      </p>
      {request.domain && <p className="text-sm font-medium [overflow-wrap:anywhere]">{request.domain}</p>}
      <p className="text-sm whitespace-pre-line [overflow-wrap:anywhere]">{request.summary}</p>
      {request.links.length > 0 && (
        <ul className="space-y-1">
          {request.links.map((link, i) => (
            <li key={i} className="[overflow-wrap:anywhere]">
              {/* Saved text is only ever opened when it is a plain https address. */}
              {isHttpsUrl(link) ? (
                <a href={link} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
                  {link}
                </a>
              ) : (
                link
              )}
            </li>
          ))}
        </ul>
      )}
      {request.neededBy && <p className="text-sm text-muted-foreground">Needed by {formatDay(request.neededBy)}</p>}
    </section>
  );
}
