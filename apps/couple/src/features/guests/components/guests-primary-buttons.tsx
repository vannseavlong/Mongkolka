"use client";

import { Download, Plus } from "lucide-react";
import { Button } from "@mongkolka/ui/button";
import { useIsAssisting } from "@/features/assist/lib/use-assist-session";
import type { Guest } from "../data/schema";
import { downloadGuestsCsv } from "../lib/guests-csv-download";
import { useGuests } from "./guests-provider";

export function GuestsPrimaryButtons({ guests }: { guests: Guest[] }) {
  const { setOpen } = useGuests();
  const assisting = useIsAssisting();
  return (
    <>
      {/* The guest list is for the couple to take away, not for an admin who is helping them. */}
      {!assisting && (
        <Button variant="outline" disabled={guests.length === 0} title="Download guest list" onClick={() => downloadGuestsCsv(guests)}>
          <Download className="size-4" aria-hidden /> <span className="max-sm:sr-only">Download</span>
        </Button>
      )}
      <Button onClick={() => setOpen("create")}>
        <Plus className="size-4" /> Add guest
      </Button>
    </>
  );
}
