import type { GuestbookData, GuestbookPhoto } from "../../types";

/** The letter shown in a guest's seal: the first character of the name (whole code point), upper-cased; "♥" when empty. */
export function guestInitial(name: string | undefined | null): string {
  const ch = Array.from((name ?? "").trim())[0];
  return ch ? ch.toLocaleUpperCase() : "♥";
}

/** The photos that can be shown (they have a link). */
export function wallPhotos(data: GuestbookData | undefined): GuestbookPhoto[] {
  return (data?.photos ?? []).filter((p) => !!p.url);
}
