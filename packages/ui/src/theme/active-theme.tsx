"use client";

import { useEffect } from "react";
import { fetchActiveTheme, type ThemeScope } from "./active-theme-api.ts";
import { syncTheme } from "./sync-theme.ts";
import { BUILD_STYLE_ID, cacheKey } from "./theme-tokens.ts";

function browserStore(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/**
 * The apps are static exports, so the theme in the HTML is the one active at build time. This
 * refreshes it in the browser. Renders nothing.
 */
export function ActiveTheme({ apiUrl, scope }: { apiUrl: string; scope: ThemeScope }) {
  useEffect(() => {
    void syncTheme({
      key: cacheKey(scope),
      store: browserStore(),
      target: document.documentElement.style,
      load: () => fetchActiveTheme(apiUrl, scope, { cache: "no-store" }),
      onOverride: (active) => {
        const style = document.getElementById(BUILD_STYLE_ID) as HTMLStyleElement | null;
        if (style) style.media = active ? "not all" : "all";
      },
    });
  }, [apiUrl, scope]);

  return null;
}
