"use client";

import { useState, type ReactNode } from "react";
import { MapPin, Navigation } from "lucide-react";
import type { CoupleInfo, DetailsContent, MapContent, Theme } from "../../types";
import { useLanguage } from "../../i18n";
import { KHMER_BODY_FONT } from "../../chrome/fonts";
import { goldStops, withAlpha } from "../../chrome/gold";
import { useSkinOrnaments } from "../khmer/skin-context";
import { mediaFor } from "../skinned/gallery-media";
import { zoomProps } from "../../photo-zoom";
import { COVENANT_CSS } from "./covenant-styles";
import { covenantPalette } from "./palette";
import { mapImage, mapPlace, pickText, scriptRuns } from "./text-logic";

export interface CovenantMapProps {
  couple?: CoupleInfo;
  theme: Theme;
  content?: MapContent;
  /** The venue's maps link from the details, used when the map has no link of its own. */
  mapUrl?: string;
  /** Supplies the venue name when the map has none of its own (set by the renderer). */
  details?: DetailsContent;
}

/** The map picture: it keeps its own shape, fades in, and opens full screen when tapped. */
function MapImage({ src, alt, theme }: { src: string; alt: string; theme: Theme }) {
  const { t } = useLanguage();
  const [ready, setReady] = useState(false);
  return (
    <span className="block" style={{ background: withAlpha(theme.accent_color, 0.08) }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- the couple's own picture on any host */}
      <img
        {...zoomProps}
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onLoad={() => setReady(true)}
        className="block h-auto w-full"
        aria-label={t("covenant.map.enlarge")}
        style={{ cursor: "zoom-in", minHeight: ready ? undefined : 240, opacity: ready ? 1 : 0, transform: ready ? "none" : "scale(1.02)", transition: "opacity .6s ease, transform .8s ease" }}
      />
    </span>
  );
}

function Shell({ theme, heading, children }: { theme: Theme; heading: string; children: ReactNode }) {
  const p = covenantPalette(theme);
  return (
    <section id="map" className="px-4 py-14 text-center sm:px-6" style={{ backgroundColor: theme.bg_color, color: theme.text_color, fontFamily: KHMER_BODY_FONT, ["--cv-hi" as string]: p.gold.hi, ["--cv-mid" as string]: p.gold.mid, ["--cv-lo" as string]: p.gold.lo }}>
      <style href="mk-covenant-css" precedence="mk-covenant">
        {COVENANT_CSS}
      </style>
      <h2 className="m-0 mb-7 font-bold" style={{ color: theme.accent_color, fontSize: "1.5rem", lineHeight: 1.7, textWrap: "balance" }}>
        {scriptRuns(heading).map((run, i) =>
          run.script === "khmer" ? (
            <span key={i} lang="km" style={{ fontSize: "0.82em" }}>{run.text}</span>
          ) : (
            <span key={i} lang="en" style={{ letterSpacing: "0.01em" }}>{run.text}</span>
          ),
        )}
      </h2>
      {children}
    </section>
  );
}

function useMap(content?: MapContent, details?: DetailsContent, mapUrl?: string) {
  const { t, language } = useLanguage();
  return {
    image: mapImage(content),
    caption: pickText(content?.captionKh, content?.captionEn, language),
    ...mapPlace(content, details, mapUrl),
    heading: t("covenant.map.heading"),
    alt: t("covenant.map.alt"),
    open: t("covenant.map.open"),
  };
}

/** A pin and the place name on one line, above the map picture. A long name wraps beside the pin. */
function Place({ name, theme }: { name: string | null; theme: Theme }) {
  if (!name) return null;
  return (
    <h3 className="m-0 mx-auto mb-6 flex max-w-xl items-start justify-center gap-1.5 text-[15px] font-semibold leading-7" style={{ color: theme.accent_color }}>
      <MapPin className="mt-1 size-5 shrink-0" aria-hidden />
      <span className="min-w-0 break-words">{name}</span>
    </h3>
  );
}

/** The button under the map that opens the saved maps link. Nothing without a link: a guessed place could mislead guests. */
function Directions({ href, label, theme }: { href: string | null; label: string; theme: Theme }) {
  const media = mediaFor(useSkinOrnaments());
  if (!href) return null;
  return (
    <div className="mt-8 flex justify-center">
      <a href={href} target="_blank" rel="noopener noreferrer" className="cv-link" style={{ ...media.button(theme), textDecoration: "none" }}>
        <Navigation className="size-4" aria-hidden />
        {label}
      </a>
    </div>
  );
}

/** Paper: the place line, the picture on cream paper in a double gold frame, then the caption. */
export function CovenantMapPaper({ theme, content, mapUrl, details }: CovenantMapProps) {
  const m = useMap(content, details, mapUrl);
  if (!m.image && !m.name && !m.href) return null;
  const g = goldStops(theme.accent_color);
  return (
    <Shell theme={theme} heading={m.heading}>
      <Place name={m.name} theme={theme} />
      {m.image && (
        <div className="mx-auto max-w-xl p-[4px]" style={{ borderRadius: 14, background: `linear-gradient(160deg, ${g.hi}, ${g.mid} 50%, ${g.lo})`, boxShadow: "0 24px 38px -24px rgba(70,40,30,.6)" }}>
          <div className="overflow-hidden" style={{ borderRadius: 11, boxShadow: "inset 0 0 0 4px #fffaf0", backgroundColor: "#fffaf0", padding: 6 }}>
            <div className="overflow-hidden" style={{ borderRadius: 8 }}>
              <MapImage src={m.image} alt={m.alt} theme={theme} />
            </div>
          </div>
        </div>
      )}
      {m.caption && <p className="m-0 mx-auto mt-4 max-w-md break-words text-[15px] leading-relaxed">{m.caption}</p>}
      <Directions href={m.href} label={m.open} theme={theme} />
    </Shell>
  );
}

/** Postcard: a slightly tilted white card with tape and a gold pin, the picture inside a thin border. */
export function CovenantMapPostcard({ theme, content, mapUrl, details }: CovenantMapProps) {
  const m = useMap(content, details, mapUrl);
  if (!m.image && !m.name && !m.href) return null;
  return (
    <Shell theme={theme} heading={m.heading}>
      <Place name={m.name} theme={theme} />
      {m.image && (
        <div className="relative mx-auto max-w-xl" style={{ transform: "rotate(-1.2deg)" }}>
          <span aria-hidden className="absolute -top-3 left-8 z-10 h-6 w-20 -rotate-6" style={{ background: withAlpha(theme.accent_color, 0.28) }} />
          <span aria-hidden className="absolute -top-4 right-8 z-10 grid size-9 place-items-center rounded-full bg-white" style={{ boxShadow: `0 0 0 2px ${theme.accent_color}` }}>
            <MapPin className="size-5" style={{ color: theme.accent_color }} aria-hidden />
          </span>
          <div className="bg-white p-3 sm:p-4" style={{ boxShadow: "0 24px 38px -20px rgba(60,30,40,.55)", outline: `1px solid ${withAlpha(theme.accent_color, 0.2)}` }}>
            <div style={{ border: `1px solid ${withAlpha(theme.accent_color, 0.5)}` }}>
              <MapImage src={m.image} alt={m.alt} theme={theme} />
            </div>
            {m.caption && <p className="m-0 mt-3 break-words text-[15px]">{m.caption}</p>}
          </div>
        </div>
      )}
      <Directions href={m.href} label={m.open} theme={theme} />
    </Shell>
  );
}
