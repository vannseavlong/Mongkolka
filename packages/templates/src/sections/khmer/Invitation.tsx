"use client";

import type { CoupleInfo, InvitationContent, Theme } from "../../types";
import { useLanguage } from "../../i18n";
import { CINZEL_FONT, MOUL_FONT } from "../../chrome/fonts";
import { withAlpha } from "../../chrome/gold";
import { Countdown } from "./Countdown";
import { OrnateSection } from "./OrnateSection";
import { buildInvitationView, type InvitationBlock } from "./invitation-logic";
import type { FamilyView } from "./lineage";
import { useSkinOrnaments } from "./skin-context";
import { textFor } from "./strings";

export interface InvitationKhmerProps {
  couple: CoupleInfo;
  theme: Theme;
  content?: InvitationContent;
}

const SCRIPT = 'var(--font-script), "Great Vibes", cursive';

type Lang = "en" | "kh";

/** English titles use the plain body font (the skin's heading font can be a script that is hard to read). */
const PLAIN_EN = { fontFamily: "inherit", fontStyle: "normal", fontSize: "1.05rem", letterSpacing: "0.02em", textTransform: "none", lineHeight: 1.6 } as const;

/** The parents of one side, as the first lines of the card. */
function Parents({ family }: { family: FamilyView | null }) {
  if (!family) return <div />;
  return (
    <div className="min-w-0 space-y-1.5 text-[13px] leading-relaxed sm:text-sm">
      {family.parents.map((line) => (
        // One parent per line ("Mr. A &" over "Mrs. B"), so a narrow column never strands half a name.
        <p key={line} className="m-0 break-words font-bold">
          {line.split(/&\s+/).map((part, i, parts) => (
            <span key={i} className="block">
              {i < parts.length - 1 ? `${part}&` : part}
            </span>
          ))}
        </p>
      ))}
    </div>
  );
}

/** "Son of / daughter of" label and the person's name. */
function Person({ family, lang, theme }: { family: FamilyView | null; lang: Lang; theme: Theme }) {
  const sk = useSkinOrnaments();
  if (!family?.name) return <div />;
  const label = textFor(lang, family.side === "groom" ? "khmer.invitation.son" : "khmer.invitation.daughter");
  return (
    <div className="min-w-0 space-y-1.5">
      <p className="m-0 text-xs opacity-75">{label}</p>
      <p
        className="m-0 break-words"
        style={{
          ...sk.heading(theme, lang),
          fontFamily: lang === "kh" ? MOUL_FONT : SCRIPT,
          fontSize: lang === "kh" ? "1rem" : "1.7rem",
          fontWeight: 700,
          textWrap: "balance",
          letterSpacing: "normal",
          textTransform: "none",
          lineHeight: lang === "kh" ? 1.9 : 1.25,
        }}
      >
        {family.name}
      </p>
    </div>
  );
}

/** Parents, then the welcome text, then the couple with the crest between them. The crest shows once, in the first block. */
function Block({ block, theme, withCrest, monogram, motion }: { block: InvitationBlock; theme: Theme; withCrest: boolean; monogram: string; motion: string }) {
  const sk = useSkinOrnaments();
  const hasParents = Boolean(block.groom?.parents.length || block.bride?.parents.length);
  const hasPeople = Boolean(block.groom?.name || block.bride?.name);
  return (
    <div lang={block.lang === "kh" ? "km" : "en"}>
      {hasParents && (
        <div className="grid grid-cols-2 gap-x-4">
          <Parents family={block.groom} />
          <Parents family={block.bride} />
        </div>
      )}
      {hasParents && (
        <div className="my-6">
          <sk.Divider color={theme.accent_color} />
        </div>
      )}
      {block.title && (
        <p className="m-0 mb-3 text-base font-bold leading-loose" style={{ ...sk.heading(theme, block.lang), ...(block.lang === "en" ? PLAIN_EN : null), textWrap: "balance" }}>
          {block.title}
        </p>
      )}
      <p className="m-0 mb-8 text-sm leading-loose opacity-90">{block.greeting}</p>
      {hasPeople && (
        <div className="grid items-center gap-x-3" style={{ gridTemplateColumns: "minmax(0,1fr) auto minmax(0,1fr)" }}>
          <Person family={block.groom} lang={block.lang} theme={theme} />
          {withCrest ? (
            <div className={`mx-auto w-fit ${motion === "float" ? "kh-float" : ""} ${motion === "shimmer" ? "kh-sweep rounded-full" : ""}`}>
              <sk.Crest color={theme.accent_color} ground={theme.bg_color} label={monogram} size={88} />
            </div>
          ) : (
            <div aria-hidden className="mx-auto h-full w-px self-stretch" style={{ minHeight: 64, backgroundImage: `linear-gradient(180deg, transparent, ${withAlpha(theme.accent_color, 0.75)}, transparent)` }} />
          )}
          <Person family={block.bride} lang={block.lang} theme={theme} />
        </div>
      )}
    </div>
  );
}

/**
 * The formal invitation: title, then one block per language (yours first): the parents (groom's side left,
 * bride's right), the welcome text, and the couple with the crest between them, the Khmer lunar and solar date, and a live countdown.
 * Returns nothing until the couple has filled something in.
 */
export function InvitationKhmer({ couple, theme, content }: InvitationKhmerProps) {
  const { t, language } = useLanguage();
  const sk = useSkinOrnaments();
  const view = buildInvitationView(content, couple, language, (lang) => textFor(lang, "khmer.invitation.formal"), (lang) => textFor(lang, "khmer.invitation.honor"));
  if (view.isEmpty) return null;

  const dateLine = { fontFamily: CINZEL_FONT, letterSpacing: "0.16em" } as const;

  return (
    <OrnateSection theme={theme} id="invitation">
      <h2 className="m-0 mb-8 text-xl sm:text-2xl" style={sk.heading(theme, language)}>
        {t("khmer.invitation.heading")}
      </h2>

      {view.looseGreeting && <p className="m-0 mb-6 whitespace-pre-line text-sm leading-loose">{view.looseGreeting}</p>}
      {view.blocks.map((block, i) => (
        <div key={block.lang}>
          {i > 0 && (
            <div aria-hidden className="mx-auto my-8 h-px w-24" style={{ backgroundImage: `linear-gradient(90deg, transparent, ${withAlpha(theme.accent_color, 0.75)}, transparent)` }} />
          )}
          {i > 0 && (
            <h3 className="m-0 mb-4 font-bold" style={{ ...sk.heading(theme, block.lang), ...(block.lang === "en" ? PLAIN_EN : null), fontSize: "1.25rem" }}>
              {textFor(block.lang, "khmer.invitation.heading")}
            </h3>
          )}
          <Block block={block} theme={theme} withCrest={i === 0} monogram={view.monogram} motion={sk.motion} />
        </div>
      ))}

      {(view.lunar || view.solarKh || view.englishDate) && (
        <div className="mt-10">
          <div aria-hidden className="mx-auto h-px w-24" style={{ backgroundImage: `linear-gradient(90deg, transparent, ${withAlpha(theme.accent_color, 0.75)}, transparent)` }} />
          <div className="mt-6 space-y-4">
            {view.lunar && (
              <p className="m-0 px-1" style={{ ...sk.heading(theme, "kh"), fontSize: "1.05rem", lineHeight: 2.3, wordSpacing: "0.15em", textWrap: "balance" }} lang="km">
                {view.lunar}
              </p>
            )}
            {view.solarKh && (
              <p className="m-0 text-[15px] leading-loose" lang="km">
                {view.solarKh}
              </p>
            )}
            {view.englishDate && (
              <p className="m-0 pt-2 text-[13px] font-semibold sm:text-sm" style={{ ...dateLine, color: theme.accent_color }}>
                {view.englishDate}
              </p>
            )}
            {(view.timeEn || view.timeKh) && (
              <p className="m-0 text-[15px] leading-loose">{language === "kh" ? view.timeKh : view.timeEn}</p>
            )}
          </div>
        </div>
      )}

      {view.startsAt && <Countdown startsAt={view.startsAt} theme={theme} />}
    </OrnateSection>
  );
}
