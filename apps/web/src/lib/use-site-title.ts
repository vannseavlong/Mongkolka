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

/**
 * Sets the tab title to the couple's slug. The site is a static shell whose built-in title is "Mongkolka", and the
 * framework can write that title back after the page loads, so the slug title is re-applied whenever it changes.
 */
export function useSiteTitle(slug: string | undefined): void {
  const title = siteTitleFromSlug(slug);
  useEffect(() => {
    if (!title) return;
    const apply = () => {
      if (document.title !== title) document.title = title;
    };
    apply();
    const el = document.head.querySelector("title");
    if (!el) return;
    const observer = new MutationObserver(apply);
    observer.observe(el, { childList: true, characterData: true, subtree: true });
    return () => observer.disconnect();
  }, [title]);
}
