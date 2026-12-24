"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@mongkolka/ui/alert";
import { Button } from "@mongkolka/ui/button";
import { Main } from "@mongkolka/ui/layout/main";
import { PageHeader } from "@mongkolka/ui/layout/page-header";
import { Intro } from "./components/intro";
import { Offers } from "./components/offers";
import { RequestDialog } from "./components/request-dialog";
import { RequestList, RequestListSkeleton } from "./components/request-list";
import type { ServiceKind } from "./data/service-requests-api";
import type { Access } from "./lib/access";
import { todayInCambodia } from "./lib/request-view";
import { useAccess } from "./lib/use-access";
import { useServiceRequests } from "./lib/use-service-requests";

const READ_ONLY_TEXT: Partial<Record<Access, string>> = {
  collaborator: "You can read everything here. Only the person who created this wedding account can send a request, or accept or decline a quote.",
  assisting: "You can read this while helping. Only the couple can send a request, or accept or decline a quote.",
};

export function ServiceRequests() {
  const s = useServiceRequests();
  const access = useAccess();
  const [asking, setAsking] = useState<ServiceKind | null>(null);
  const today = todayInCambodia(new Date());
  const canAct = access === "partner";
  const creating = s.busy?.kind === "create";

  async function accept(requestId: string, quoteVersion: string) {
    const done = await s.accept(requestId, quoteVersion);
    if (done) toast.success("Quote accepted. We will contact you.");
    return done;
  }

  async function decline(requestId: string, reason: string) {
    const done = await s.decline(requestId, reason);
    if (done) toast.success("Done. We will not go ahead with this request.");
    return done;
  }

  return (
    <>
      <PageHeader title="Custom services" description="A design or a website address made just for you." />
      <Main fluid>
        <div className="flex max-w-3xl flex-col gap-6">
          <Intro />

          {s.notReady ? (
            <Alert>
              <AlertTitle>This service is not open yet</AlertTitle>
              <AlertDescription>
                <p className="text-sm">
                  We are still getting it ready. If you need something now, use the{" "}
                  <Link href="/profile#help" className="text-foreground underline underline-offset-4">
                    Help card on your Profile page
                  </Link>
                  .
                </p>
              </AlertDescription>
            </Alert>
          ) : s.forbidden ? (
            <Alert variant="destructive">
              <AlertTitle>You do not have access to this</AlertTitle>
              <AlertDescription>Ask the person who created the wedding account.</AlertDescription>
            </Alert>
          ) : (
            <>
              {READ_ONLY_TEXT[access] && <p className="text-sm text-muted-foreground">{READ_ONLY_TEXT[access]}</p>}
              <Offers
                showActions={canAct}
                disabled={s.requests === null || s.busy !== null}
                onAsk={(kind) => {
                  s.clearFailed(); // an old failure must not show inside the new dialog
                  setAsking(kind);
                }}
              />
              <section aria-labelledby="services-list-title" className="flex flex-col gap-4">
                <h2 id="services-list-title" className="font-medium">
                  Your requests
                </h2>
                {s.loadError && !s.loading && (
                  <Alert variant="destructive">
                    <AlertTitle>Could not load your requests</AlertTitle>
                    <AlertDescription className="flex flex-wrap items-center gap-3">
                      {s.loadError}
                      <Button size="sm" variant="outline" onClick={() => void s.reload()}>
                        Try again
                      </Button>
                    </AlertDescription>
                  </Alert>
                )}
                {s.loading && <RequestListSkeleton />}
                {s.requests && (
                  <RequestList requests={s.requests} today={today} readOnly={!canAct} busy={s.busy} failed={s.failed} accept={accept} decline={decline} />
                )}
              </section>
            </>
          )}
        </div>
      </Main>
      <RequestDialog
        kind={asking}
        today={today}
        busy={creating}
        error={s.failed?.kind === "create" ? s.failed.message : null}
        onClose={() => {
          if (creating) return; // the request is on its way; closing now would hide its result
          setAsking(null);
          s.clearFailed();
        }}
        onSubmit={async (kind, values) => {
          const sent = await s.create(kind, values);
          if (sent) toast.success("Request sent. We will read it and send you a quote.");
          return sent;
        }}
      />
    </>
  );
}
