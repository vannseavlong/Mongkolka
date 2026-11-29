"use client";

import type { CoupleInfo, DetailsContent, Theme } from "../../types";
import { zoomProps } from "../../photo-zoom";
import { useLanguage, type TranslationKey } from "../../i18n";
import { CINZEL_FONT } from "../../chrome/fonts";
import { withAlpha } from "../../chrome/gold";
import { OrnateSection } from "./OrnateSection";
import { safeHttpsUrl } from "./skin-logic";
import { useSkinOrnaments } from "./skin-context";

export interface DetailsKhmerProps {
  couple: CoupleInfo;
  theme: Theme;
  content?: DetailsContent;
  /** Heading dictionary key; defaults to the Khmer "Location" heading. The skinned details pass the standard "Event Details". */
  headingKey?: TranslationKey;
}

/**
 * Location and venue: one card per event (ceremony, reception), each with its own arched photo,
 * ritual icon, name, time and place name. No map link, address line or dress code.
 */
export function DetailsKhmer({
  theme,
  content,
  headingKey = "khmer.details.heading",
}: DetailsKhmerProps) {
  const { t } = useLanguage();
  const sk = useSkinOrnaments();
  if (!content) return null;
  const shared = safeHttpsUrl(content.venueImageUrl);
  const rows = [
    {
      key: "ceremony",
      icon: "ring" as const,
      label: t("section.details.ceremony"),
      time: content.ceremonyTime,
      venue: content.ceremonyVenue,
      image: safeHttpsUrl(content.ceremonyImageUrl) ?? shared,
    },
    {
      key: "reception",
      icon: "dinner" as const,
      label: t("section.details.reception"),
      time: content.receptionTime,
      venue: content.receptionVenue,
      image: safeHttpsUrl(content.receptionImageUrl) ?? shared,
    },
  ].filter((r) => r.time || r.venue);
  if (rows.length === 0) return null;

  return (
    <OrnateSection theme={theme} id="details" heading={t(headingKey)}>
      <div
        className={`grid gap-6 text-center ${rows.length > 1 ? "sm:grid-cols-2" : "mx-auto max-w-sm"}`}
      >
        {rows.map((r) => {
          const Icon = sk.icons[r.icon];
          return (
            <div
              key={r.key}
              className="overflow-hidden rounded-2xl pb-6"
              style={{
                border: `1px solid ${withAlpha(theme.accent_color, 0.4)}`,
                background: withAlpha(theme.accent_color, 0.06),
              }}
            >
              {r.image && (
                <div
                  className="mb-5 w-full overflow-hidden"
                  style={{
                    aspectRatio: "4 / 3",
                    borderRadius: "50% 50% 0 0 / 28% 28% 0 0",
                    borderBottom: `1px solid ${withAlpha(theme.accent_color, 0.4)}`,
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    {...zoomProps}
                    src={r.image}
                    alt={r.venue ?? r.label}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </div>
              )}
              <div className="px-4">
                <div className="mx-auto mb-3 w-fit">
                  <Icon
                    color={theme.accent_color}
                    size={34}
                    strokeWidth={sk.iconStroke}
                  />
                </div>
                <p
                  className="m-0 text-sm font-semibold"
                  style={{ color: theme.accent_color }}
                >
                  {r.label}
                </p>
                {r.time && (
                  <p
                    className="m-0 mt-2 text-[15px] font-semibold"
                    style={{
                      fontFamily: CINZEL_FONT,
                      color: theme.accent_color,
                    }}
                  >
                    {r.time}
                  </p>
                )}
                {r.venue && (
                  <p className="m-0 mt-1 break-words text-[15px] font-semibold leading-snug">
                    {r.venue}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </OrnateSection>
  );
}
