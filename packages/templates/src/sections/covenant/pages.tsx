"use client";

import type { ReactNode } from "react";
import type { CoupleInfo, GuestbookData, GuestbookResult, GuestbookSubmission, Theme } from "../../types";
import { GuestProvider, useGuest } from "../../guest-context";
import { useLanguage } from "../../i18n";
import { KHMER_BODY_FONT } from "../../chrome/fonts";
import { withAlpha } from "../../chrome/gold";
import { formatCoupleNames } from "../../format";
import { SkinProvider, useSkinOrnaments } from "../khmer/skin-context";
import { MediaSection } from "../skinned/gallery-section";
import { SkinCard } from "../skinned/guestbook-card";
import { useGuestbookForm } from "../skinned/guestbook-form";
import { SkinGuestbookForm } from "../skinned/GuestbookSkinForm";
import { PhotoZoom } from "../../photo-zoom";
import { COVENANT_CSS } from "./covenant-styles";
import { Cross } from "./cross";
import { wishesWithWords } from "./memories-logic";
import { LazyImage, masonryRatio } from "./lazy-image";
import { wallPhotos } from "./wall-logic";
import { WishCard } from "./wish-card";

export type WallStatus = "loading" | "ready" | "error";

interface PageProps {
  theme: Theme;
  couple: CoupleInfo;
  data?: GuestbookData;
  status: WallStatus;
  /** Link back to the invitation. */
  backHref: string;
  /** The invited guest's name (`?to=`), to prefill forms. */
  guestName?: string;
  /** Same guestbook submit the invitation page uses. When given, the photos tab offers the upload form. */
  onSubmit?: (s: GuestbookSubmission) => Promise<GuestbookResult>;
}

function Back({ href, theme }: { href: string; theme: Theme }) {
  const { t } = useLanguage();
  return (
    <a
      href={href}
      aria-label={t("covenant.back")}
      className="cv-link absolute left-4 top-4 !min-h-11 !px-4 text-sm"
      style={{ color: theme.accent_color, border: `1px solid ${withAlpha(theme.accent_color, 0.6)}`, backgroundColor: "#ffffff" }}
    >
      ← {t("covenant.backShort")}
    </a>
  );
}

function Notice({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="m-0 mx-auto max-w-sm text-base opacity-80">
      {children}
    </p>
  );
}

function PageFrame({ theme, couple, title, backHref, children }: { theme: Theme; couple: CoupleInfo; title: string; backHref: string; children: ReactNode }) {
  const sk = useSkinOrnaments();
  const { language } = useLanguage();
  return (
    <main style={{ minHeight: "100svh", backgroundColor: theme.bg_color, fontFamily: KHMER_BODY_FONT, color: theme.text_color }}>
      <style href="mk-covenant-css" precedence="mk-covenant">
        {COVENANT_CSS}
      </style>
      <div className="relative px-4 pt-10 text-center">
        <Back href={backHref} theme={theme} />
        <div className="mx-auto w-fit">
          <Cross color={theme.accent_color} size={56} glow />
        </div>
        <p className="m-0 mt-3 text-sm opacity-80" lang={language === "kh" ? "km" : "en"}>
          {formatCoupleNames(couple)}
        </p>
      </div>
      <MediaSection theme={theme} id="wall" heading={title}>
        {children}
        <div className="mx-auto mt-14 w-fit opacity-70" aria-hidden>
          <sk.Divider color={theme.accent_color} width={160} />
        </div>
      </MediaSection>
    </main>
  );
}

function WishList({ theme, data }: Pick<PageProps, "theme" | "data">) {
  const photos = new Map((data?.photos ?? []).map((p) => [p.photo_id, p]));
  const wishes = wishesWithWords(data);
  return (
    <ul data-zoom-group className="m-0 mx-auto max-w-5xl list-none columns-1 gap-5 p-0 pt-2 sm:columns-2 lg:columns-3">
      {wishes.map((w, i) => (
        <li key={w.wish_id} className="mb-5 break-inside-avoid">
          <WishCard theme={theme} wish={w} photo={w.photo_id ? photos.get(w.photo_id) : undefined} index={i} />
        </li>
      ))}
    </ul>
  );
}

/** Photos woven into columns (each box keeps a fixed shape while it loads), the guest's name on a soft scrim. */
function PhotoGrid({ theme, data }: Pick<PageProps, "theme" | "data">) {
  const { t } = useLanguage();
  const photos = wallPhotos(data);
  const accent = theme.accent_color;
  return (
    <ul data-zoom-group className="m-0 mx-auto max-w-5xl list-none columns-2 gap-3 p-0 sm:columns-3 sm:gap-4 lg:columns-4">
      {photos.map((p, i) => (
        <li key={p.photo_id} className="mb-3 break-inside-avoid sm:mb-4">
          <div
            className="cv-photo-card block"
            style={{ borderRadius: 18, boxShadow: `0 0 0 1px ${withAlpha(accent, 0.45)}, 0 16px 28px -20px ${withAlpha(accent, 0.8)}` }}
          >
            <LazyImage zoom src={p.url} alt={p.uploader_name ? `${t("grace.guestbook.photoBy")} ${p.uploader_name}` : t("grace.guestbook.photoBy")} tint={accent} ratio={masonryRatio(i)} eager={i < 4} />
            {p.uploader_name && <span className="cv-photo-name pointer-events-none">{p.uploader_name}</span>}
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Upload form (when the page can submit), then whatever guests shared: photos and wishes together, each only if there are any. */
function WallBody({ theme, data, status, onSubmit }: Pick<PageProps, "theme" | "data" | "status" | "onSubmit">) {
  const { t } = useLanguage();
  const { name } = useGuest();
  const form = useGuestbookForm(name, onSubmit ?? (async () => ({ status: "pending" as const })), { quietReset: true });
  const hasPhotos = wallPhotos(data).length > 0;
  const hasWishes = wishesWithWords(data).length > 0;
  return (
    <>
      {onSubmit && (
        <div className="mx-auto mb-12 max-w-xl">
          <SkinCard theme={theme}>
            <SkinGuestbookForm theme={theme} form={form} />
          </SkinCard>
        </div>
      )}
      {status === "loading" ? (
        <Notice>{t("covenant.loadingWall")}…</Notice>
      ) : status === "error" ? (
        <Notice>{t("covenant.loadFailed")}</Notice>
      ) : !hasPhotos && !hasWishes ? (
        <Notice>{t("covenant.wall.empty")}</Notice>
      ) : (
        <div className="flex flex-col gap-12">
          {hasPhotos && <PhotoGrid theme={theme} data={data} />}
          {hasWishes && <WishList theme={theme} data={data} />}
        </div>
      )}
    </>
  );
}

/**
 * The guest sub-page of a Covenant site: the couple's header with a back button, one title, then the guest photos and
 * wishes together (a part with nothing to show is left out), plus the upload form when the page can submit.
 * `/wishes` and `/photos` both open it. Display and submit rules are the couple's own, as on the invitation page.
 */
export function CovenantWallPage(props: PageProps) {
  const { t } = useLanguage();
  return (
    <SkinProvider skin="covenant">
      <GuestProvider name={props.guestName}>
        <PhotoZoom theme={props.theme}>
          <PageFrame theme={props.theme} couple={props.couple} title={t("covenant.wall.title")} backHref={props.backHref}>
            <WallBody theme={props.theme} data={props.data} status={props.status} onSubmit={props.onSubmit} />
          </PageFrame>
        </PhotoZoom>
      </GuestProvider>
    </SkinProvider>
  );
}

export const CovenantWishesPage = CovenantWallPage;
export const CovenantPhotosPage = CovenantWallPage;
