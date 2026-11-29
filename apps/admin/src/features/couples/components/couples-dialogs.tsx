"use client";

import { CouplesDomainDialog } from "./couples-domain-dialog";
import { CouplesSuspendDialog } from "./couples-suspend-dialog";
import { useCouples } from "./couples-provider";

export function CouplesDialogs() {
  const { open, setOpen, currentRow, setCurrentRow } = useCouples();

  function close(state: boolean, dialog: "suspend" | "domain") {
    setOpen(state ? dialog : null);
    if (!state) setTimeout(() => setCurrentRow(null), 500);
  }

  return (
    <>
      {currentRow && (
        <CouplesSuspendDialog
          key={`couple-suspend-${currentRow.couple_id}`}
          open={open === "suspend"}
          onOpenChange={(state) => close(state, "suspend")}
          currentRow={currentRow}
        />
      )}
      {currentRow && open === "domain" && (
        <CouplesDomainDialog
          key={`couple-domain-${currentRow.couple_id}`}
          open
          onOpenChange={(state) => close(state, "domain")}
          currentRow={currentRow}
        />
      )}
    </>
  );
}
