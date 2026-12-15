"use client";

import { BrandMark } from "@mongkolka/ui/layout/brand-mark";
import { useElapsed } from "@/lib/use-elapsed";
import { estimatedProgress, loaderLanguage, waitStage } from "@/lib/wake-wait";

const KHMER_FONT = 'var(--font-khmer, "Noto Serif Khmer"), serif';
const COPY = {
  loading: { kh: "កំពុងបើក…", en: "Opening…" },
  retry: { kh: "សាកម្តងទៀត", en: "Try again" },
} as const;

/**
 * Loading screen of a public wedding site while the API wakes up: the logo, then one word and a
 * timed bar, then a single Try again button. `failed` jumps straight to Try again (the fetch gave up).
 */
export function WeddingLoading({ lang, failed = false }: { lang?: string | null; failed?: boolean }) {
  const elapsed = useElapsed();
  const language = loaderLanguage(lang);
  const stage = failed ? "slow" : waitStage(elapsed);
  const progress = estimatedProgress(elapsed);
  const showKh = language !== "en";
  const showEn = language !== "kh";
  const pick = (copy: { kh: string; en: string }) => (showEn ? copy.en : copy.kh);
  const announcement = stage === "loading" ? pick(COPY.loading) : stage === "slow" ? pick(COPY.retry) : "";

  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-5 bg-background px-6 text-center text-foreground">
      <BrandMark className="size-16 rounded-2xl motion-safe:animate-pulse" />
      {/* Always mounted, so screen readers announce the text when it changes. */}
      <p role="status" className="sr-only">
        {announcement}
      </p>

      {stage === "loading" && (
        <>
          <p className="flex flex-col items-center gap-1" aria-hidden>
            {showKh && (
              <span lang="km" className="text-lg leading-relaxed" style={{ fontFamily: KHMER_FONT }}>
                {COPY.loading.kh}
              </span>
            )}
            {showEn && <span className="font-display text-xl">{COPY.loading.en}</span>}
          </p>
          <div
            role="progressbar"
            aria-label={pick(COPY.loading)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
            aria-valuetext={announcement}
            className="h-1 w-full max-w-60 overflow-hidden rounded-full bg-muted"
          >
            <div className="h-full rounded-full bg-primary transition-[width] duration-500 ease-out" style={{ width: `${progress}%` }} />
          </div>
        </>
      )}

      {stage === "slow" && (
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="min-h-11 rounded-full bg-primary px-6 py-2.5 text-[15px] text-primary-foreground"
        >
          {showKh && (
            <span lang="km" style={{ fontFamily: KHMER_FONT }}>
              {COPY.retry.kh}
            </span>
          )}
          {showKh && showEn && " · "}
          {showEn && COPY.retry.en}
        </button>
      )}
    </main>
  );
}
