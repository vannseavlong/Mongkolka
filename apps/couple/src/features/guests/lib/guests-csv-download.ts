import type { Guest } from "../data/schema";
import { guestsCsvFileName, guestsToCsv } from "./guests-csv";

/** Saves the guest list from data already in the page. Nothing is sent anywhere. */
export function downloadGuestsCsv(guests: Guest[]): void {
  const url = URL.createObjectURL(new Blob([guestsToCsv(guests)], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = guestsCsvFileName(new Date());
  link.click();
  // Not at once: Safari may still be reading the file.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
