"use client";

import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import type { GuestbookData, Theme } from "../../types";
import { GuestProvider } from "../../guest-context";
import { useLanguage } from "../../i18n";
import { KHMER_BODY_FONT } from "../../chrome/fonts";
import { withAlpha } from "../../chrome/gold";
import type { SkinId } from "../skins";
import { SkinProvider, useSkinOrnaments } from "../khmer/skin-context";
import { MediaSection } from "../skinned/gallery-section";
import { PhotoZoom } from "../../photo-zoom";
import { COVENANT_CSS } from "./covenant-styles";
import { wishesWithWords } from "./memories-logic";
import { LazyImage, masonryRatio } from "./lazy-image";
import { wallPhotos } from "./wall-logic";
import { WishCard } from "./wish-card";

export type WallStatus = "loading" | "ready" | "error";

interface PageProps {
  theme: Theme;
  data?: GuestbookData;
  status: WallStatus;
  /** Link back to the invitation. */
  backHref: string;
  /** The invited guest's name (`?to=`). */
  guestName?: string;
  /** The site's template family: every template uses this page, and only Covenant closes it with a cross. */
  skin?: SkinId | null;
}

/** The round arrow button, the same as on the all-photos page. */
function Back({ href, theme }: { href: string; theme: Theme }) {
  const { t } = useLanguage();
  return (
    <a
      href={href}
      aria-label={t("covenant.back")}
      title={t("covenant.back")}
      className="inline-flex size-11 items-center justify-center rounded-full border transition-colors hover:opacity-80"
      style={{ borderColor: withAlpha(theme.accent_color, 0.5), color: theme.text_color, backgroundColor: withAlpha("#ffffff", 0.55) }}
    >
      <ArrowLeft className="size-5" aria-hidden />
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

function PageFrame({ theme, title, backHref, children }: { theme: Theme; title: string; backHref: string; children: ReactNode }) {
  const sk = useSkinOrnaments();
  return (
    <main style={{ minHeight: "100svh", backgroundColor: theme.bg_color, fontFamily: KHMER_BODY_FONT, color: theme.text_color }}>
      <style href="mk-covenant-css" precedence="mk-covenant">
        {COVENANT_CSS}
      </style>
      <div className="sticky top-0 z-10 flex items-center px-4 py-3 backdrop-blur-md sm:px-8" style={{ backgroundColor: withAlpha(theme.bg_color, 0.78) }}>
        <Back href={backHref} theme={theme} />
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
    // One full-width column on phones; from `sm` up, fixed-width tracks centred as a group (see `.cv-wish-grid`).
    // `w-full` matters: inside the flex column, `mx-auto` alone shrinks the list to its content and the grid overflows the screen.
    <ul data-zoom-group className="cv-wish-grid m-0 mx-auto grid w-full list-none justify-center gap-5 p-0 pt-2">
      {wishes.map((w, i) => (
        <li key={w.wish_id}>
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
    <ul data-zoom-group className="m-0 mx-auto w-full max-w-5xl list-none columns-2 gap-3 p-0 sm:columns-3 sm:gap-4 lg:columns-4">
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

/** Whatever guests shared: photos and wishes together, each only if there are any. */
function WallBody({ theme, data, status }: Pick<PageProps, "theme" | "data" | "status">) {
  const { t } = useLanguage();
  const hasPhotos = wallPhotos(data).length > 0;
  const hasWishes = wishesWithWords(data).length > 0;
  return (
    <>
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
 * The guest sub-page of a site: a back button, one title, then the guest photos and
 * wishes together (a part with nothing to show is left out).
 * `/wishes` and `/photos` both open it. Display only: guests send photos and wishes from the invitation page, and the couple's approval rules apply.
 */
export function CovenantWallPage(props: PageProps) {
  const { t } = useLanguage();
  return (
    <SkinProvider skin={props.skin ?? null}>
      <GuestProvider name={props.guestName}>
        <PhotoZoom theme={props.theme}>
          <PageFrame theme={props.theme} title={t("covenant.wall.title")} backHref={props.backHref}>
            <WallBody theme={props.theme} data={props.data} status={props.status} />
          </PageFrame>
        </PhotoZoom>
      </GuestProvider>
    </SkinProvider>
  );
}

export const CovenantWishesPage = CovenantWallPage;
export const CovenantPhotosPage = CovenantWallPage;
