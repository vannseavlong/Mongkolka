"use client";

import { Button } from "@mongkolka/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@mongkolka/ui/dialog";
import { Input } from "@mongkolka/ui/input";
import { Label } from "@mongkolka/ui/label";
import type { Couple } from "../data/schema";
import { isSiteLive } from "../lib/domain-rules";
import { useCustomDomain } from "../lib/use-custom-domain";

export function CouplesDomainDialog({
  open,
  onOpenChange,
  currentRow,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentRow: Couple;
}) {
  const domain = useCustomDomain(currentRow);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Custom domain</DialogTitle>
          <DialogDescription className="[overflow-wrap:anywhere]">
            Show the site of {currentRow.partner1_name ?? currentRow.partner1_email} on their own domain.
          </DialogDescription>
        </DialogHeader>

        {!isSiteLive(currentRow) && (
          <p className="rounded-md border border-destructive/40 p-3 text-sm text-destructive">
            This site is not active and published, so the domain will show &quot;Page not found&quot; for now.
          </p>
        )}

        <form
          className="flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (domain.canSave) domain.save();
          }}
        >
          <Label htmlFor="custom-domain">Domain</Label>
          <Input
            id="custom-domain"
            placeholder="name.com"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            value={domain.input}
            aria-invalid={!!domain.error}
            onChange={(e) => domain.change(e.target.value)}
          />
          {domain.error && (
            <p role="alert" className="text-sm text-destructive">
              {domain.error}
            </p>
          )}
          {domain.confirmingRemove && (
            <p role="alert" className="text-sm text-destructive [overflow-wrap:anywhere]">
              {domain.stored} will stop showing this site. Select Confirm remove to continue.
            </p>
          )}
          <DialogFooter className="gap-2 pt-2">
            {domain.stored && (
              <Button type="button" variant="outline" disabled={domain.saving} onClick={domain.remove}>
                {domain.confirmingRemove ? "Confirm remove" : "Remove"}
              </Button>
            )}
            <Button type="submit" disabled={!domain.canSave}>
              {domain.saving ? "Working…" : "Save"}
            </Button>
          </DialogFooter>
        </form>

        {domain.stored && (
          <div className="flex min-w-0 flex-col gap-2 border-t pt-4 text-sm [overflow-wrap:anywhere]">
            <p className="font-medium">Finish the setup</p>
            <ol className="list-decimal space-y-1 ps-5 text-muted-foreground">
              <li>Firebase console, Hosting, the web site: add custom domain {domain.stored}.</li>
              <li>Add the DNS records Firebase shows at the domain registrar.</li>
              <li>Optional: add www.{domain.stored} in Firebase as a redirect to {domain.stored}.</li>
              <li>Wait for the certificate (up to 24 hours), then test. Changes here take about a minute.</li>
            </ol>
            <a
              className="w-fit underline underline-offset-4"
              href={`https://${domain.stored}`}
              target="_blank"
              rel="noreferrer"
            >
              Open https://{domain.stored}
            </a>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
