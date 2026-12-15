"use client";

import { useSyncExternalStore } from "react";
import { useSearchParams } from "next/navigation";
import { resolveInitialLanguage } from "@mongkolka/templates";
import { PageMessage } from "@/components/loading-state";
import { WeddingLoading } from "@/components/wedding-loading";
import { brandUrl } from "@/lib/brand-url";
import { guestGreetingFrom } from "@/lib/guest-name";
import { isMainHost } from "@/lib/hosts";
import { useRouteParam } from "@/lib/route-param";
import { useApi } from "@/lib/use-api";
import { useSiteTitle } from "@/lib/use-site-title";
import { SiteView } from "./site-view";
import type { PublicSiteResponse } from "./types";

/** The couple slug for this page: the first path segment, or the custom domain's couple. */
function useSlug(): { slug: string | undefined; failed: boolean; unreachable: boolean } {
  const pathSlug = useRouteParam();
  // null during the static build / first render, the real hostname in the browser.
  const host = useSyncExternalStore(
    () => () => {},
    () => window.location.hostname.toLowerCase(),
    () => null,
  );
  const needsDomain = host !== null && !pathSlug && !isMainHost(host);
  // Through useApi so a cold API is retried like the site itself, instead of showing "not found".
  const domain = useApi<{ slug?: string }>(needsDomain && host ? `/public/api/site-by-domain/${encodeURIComponent(host)}` : null);

  if (pathSlug) return { slug: pathSlug, failed: false, unreachable: false };
  if (needsDomain) {
    if (domain.status === "ready") return { slug: domain.data.slug || undefined, failed: !domain.data.slug, unreachable: false };
    return { slug: undefined, failed: domain.status === "not-found", unreachable: domain.status === "error" };
  }
  return { slug: undefined, failed: host !== null, unreachable: false };
}

export function SlugClient() {
  const query = useSearchParams();
  const { slug, failed, unreachable } = useSlug();
  useSiteTitle(slug);
  const state = useApi<PublicSiteResponse>(slug ? `/public/api/site/${encodeURIComponent(slug)}` : null);
  // `?g=` is a short invitation code: the guest's name(s) come from the API. Old `?name=` links still work.
  const code = query.get("g");
  const guest = useApi<{ name: string }>(slug && code ? `/public/api/site/${encodeURIComponent(slug)}/guest/${encodeURIComponent(code)}` : null);

  if (failed || state.status === "not-found") {
    return <PageMessage withChrome={false} title="Page not found" body="This wedding website doesn't exist or isn't published." />;
  }
  if (unreachable || state.status === "error") {
    return <WeddingLoading lang={query.get("lang")} failed />;
  }
  // The opening greets the guest by name, so wait for the name instead of showing it a moment late.
  if (state.status === "loading" || (code && guest.status === "loading")) return <WeddingLoading lang={query.get("lang")} />;

  // `name` (or the alias `to`) may hold several guests, comma-separated; capped at 80 characters.
  // An unknown or failed code simply greets no one.
  const greetingSource = code ? (guest.status === "ready" ? { name: guest.data.name } : {}) : Object.fromEntries(query.entries());
  const guestGreeting = guestGreetingFrom(greetingSource);
  const lang = resolveInitialLanguage(query.get("lang"), state.data.profile?.default_language);
  return <SiteView site={state.data} guestGreeting={guestGreeting} initialLanguage={lang} brandUrl={brandUrl()} />;
}
