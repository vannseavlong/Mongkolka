"use client";

import {
  LanguageProvider,
  LanguageToggle,
  sampleContentFor,
  skinFromComponents,
  sampleCoupleFor,
  SAMPLE_GUESTBOOK,
  SAMPLE_GUESTBOOK_ACTIONS,
  sampleGuestbookSubmit,
  SiteRenderer,
  SECTION_KEYS,
  type SectionKey,
  type SiteRendererSection,
  type SiteRendererTemplate,
} from "@mongkolka/templates";

type DefaultSections = { section_key: SectionKey; enabled: boolean }[];

/** The same rule as the API's isOnByDefault: what this template has a design for, and the footer. */
const designedSections = (components: SiteRendererTemplate["default_components"]): DefaultSections =>
  SECTION_KEYS.map((key) => ({ section_key: key, enabled: key === "footer" || key in components }));

/**
 * Sections to preview: the template's own `default_sections` (ordered, with on/off) when the
 * API supplies it and it is a usable list, otherwise what a new site on this template starts with.
 */
function previewSections(defaults: unknown, components: SiteRendererTemplate["default_components"]): SiteRendererSection[] {
  const known = new Set<string>(SECTION_KEYS);
  const usable = Array.isArray(defaults) ? (defaults as DefaultSections).filter((d) => d && known.has(d.section_key)) : [];
  const list = usable.length > 0 ? usable : designedSections(components);
  return list.map((d, index) => ({
    section_id: d.section_key,
    section_key: d.section_key,
    component_id: null,
    color_override: null,
    display_order: index,
    enabled: d.enabled !== false,
  }));
}

export function TemplatePreview({
  template,
  fullPage = false,
  initialLanguage = "en",
  guestGreeting,
  brandUrl,
}: {
  template: SiteRendererTemplate & { default_sections?: unknown };
  fullPage?: boolean;
  initialLanguage?: "en" | "kh";
  /** From `?to=` / `?name=` on the preview page; falls back to a generic "Guest" (not for Covenant). */
  guestGreeting?: string;
  /** Main-site URL for the footer credit link (undefined = plain text). */
  brandUrl?: string;
}) {
  const skin = skinFromComponents(template.default_components);
  const sample = sampleContentFor(skin);
  const site = (
    <SiteRenderer
      template={template}
      sections={previewSections(template.default_sections, template.default_components)}
      couple={sampleCoupleFor(skin)}
      buildContent={(sectionKey) => sample[sectionKey] ?? {}}
      // Other templates preview with a generic "Guest"; Covenant shows no guest box unless the link names someone, like a real site.
      guestGreeting={guestGreeting ?? (skin === "covenant" ? undefined : "Guest")}
      extraProps={(sectionKey) => {
        // Sample data only: nothing is sent anywhere from a template preview.
        if (sectionKey === "rsvp") return { onSubmit: async () => {} };
        if (sectionKey === "guestbook") {
          return { guestbook: SAMPLE_GUESTBOOK, photosHref: "#guestbook", wishesHref: "#guestbook", actions: SAMPLE_GUESTBOOK_ACTIONS, onSubmit: sampleGuestbookSubmit };
        }
        if (sectionKey === "footer") return { brandUrl };
        return {};
      }}
    />
  );

  // fullPage: the subdomain preview renders the site as a real page (no frame).
  if (fullPage) {
    return (
      <LanguageProvider initialLanguage={initialLanguage}>
        <LanguageToggle theme={{ text_color: template.default_theme.text_color }} />
        {site}
      </LanguageProvider>
    );
  }

  return (
    <LanguageProvider initialLanguage={initialLanguage}>
      <div className="relative h-160 overflow-hidden rounded-xl border" style={{ transform: "translateZ(0)" }}>
        <div className="h-full overflow-y-auto">{site}</div>
      </div>
    </LanguageProvider>
  );
}
