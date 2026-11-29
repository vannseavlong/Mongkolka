import type { ChromeConfig, PartialTheme, SectionKey, Theme } from "@mongkolka/templates";

export interface PublicSiteResponse {
  couple: {
    partner1_name: string | null;
    partner2_name: string | null;
    wedding_date: string | null;
    slug: string;
  };
  profile: {
    profile_id: string;
    love_story: string | null;
    cover_photo_url: string | null;
    ceremony_time: string | null;
    ceremony_venue: string | null;
    ceremony_address: string | null;
    reception_time: string | null;
    reception_venue: string | null;
    reception_address: string | null;
    dress_code: string | null;
    map_url?: string | null;
    venue_image_url?: string | null;
    ceremony_image_url?: string | null;
    reception_image_url?: string | null;
    site_template_id: string | null;
    theme_override: PartialTheme | null;
    /** Language the site opens in; null/absent = Khmer. */
    default_language?: "en" | "kh" | null;
  } | null;
  template: {
    template_id: string;
    name: string;
    default_theme: Theme;
    default_components: Partial<Record<SectionKey, string>>;
    /** Shared chrome switches (music, dock, particles); null/absent = none. */
    chrome?: ChromeConfig | null;
    status: string;
  } | null;
  sections: {
    section_id: string;
    section_key: SectionKey;
    component_id: string | null;
    color_override: PartialTheme | null;
    display_order: number;
    enabled: boolean;
    content: unknown;
    /** The section's own heading per language; absent = the template's wording. */
    title?: { kh?: string | null; en?: string | null } | null;
  }[];
}
