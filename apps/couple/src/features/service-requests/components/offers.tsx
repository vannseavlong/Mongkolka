"use client";

import { Globe, Palette } from "lucide-react";
import { Button } from "@mongkolka/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@mongkolka/ui/card";
import type { ServiceKind } from "../data/service-requests-api";
import { KIND_LABEL } from "../lib/request-view";

const OFFERS: Array<{ kind: ServiceKind; icon: typeof Globe; text: string; action: string }> = [
  {
    kind: "design",
    icon: Palette,
    text: "A look made only for your wedding, when the free styles are not quite what you have in mind.",
    action: "Ask for a custom design",
  },
  {
    kind: "domain",
    icon: Globe,
    text: "A website address with your own names. The name must be bought first, and then renewed every year to keep it.",
    action: "Ask for your own domain",
  },
];

export function Offers({ showActions, disabled, onAsk }: { showActions: boolean; disabled: boolean; onAsk: (kind: ServiceKind) => void }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {OFFERS.map(({ kind, icon: Icon, text, action }) => (
        <Card key={kind} className={showActions ? "gap-4" : "pb-6"}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Icon className="size-5" aria-hidden /> {KIND_LABEL[kind]}
            </CardTitle>
            <CardDescription>{text}</CardDescription>
          </CardHeader>
          {showActions && (
            <CardContent className="mt-auto">
              <Button variant="outline" disabled={disabled} onClick={() => onAsk(kind)} className="w-full sm:w-auto">
                {action}
              </Button>
            </CardContent>
          )}
        </Card>
      ))}
    </div>
  );
}
