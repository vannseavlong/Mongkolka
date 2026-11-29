"use client";

import { useEffect } from "react";

/** "vutha-sonita" -> "Vutha-Sonita": the browser tab name for a couple's published site. */
export function siteTitleFromSlug(slug: string | undefined): string | undefined {
  if (!slug) return undefined;
  const title = slug
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("-");
  return title || undefined;
}

/** Sets the tab title to the couple's slug. The site is a static shell, so the title is set in the browser. */
export function useSiteTitle(slug: string | undefined): void {
  const title = siteTitleFromSlug(slug);
  useEffect(() => {
    if (title) document.title = title;
  }, [title]);
}
