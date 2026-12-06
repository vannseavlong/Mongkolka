import { publicMediaUrls, toPublicUrl } from "../../utils/media-url.js";
import { randomUUID } from "node:crypto";
import { PublicSiteModel } from "./public-site.model.js";
import { TtlCache } from "../../utils/ttl-cache.js";
import { inviteNames } from "../../utils/invite-code.js";
import { PublicSiteCache, type CachedSite } from "./public-site.cache.js";

export interface RsvpSubmissionInput {
  name: string;
  attending: boolean;
  plusOne: boolean;
  message?: string;
}

// Custom-domain lookups are public and unauthenticated, so they are cached (hits briefly, misses
// shorter) to keep a scanner from turning into one Sheets read per request. The short hit TTL is
// the invalidation: a changed domain or unpublished site stops resolving within a minute.
const DOMAIN_HIT_TTL_MS = 60 * 1000;
const DOMAIN_MISS_TTL_MS = 20 * 1000;
const domainCache = new TtlCache<{ slug: string | null }>(DOMAIN_HIT_TTL_MS, 500);

// Invitation-code lookups are public, so they are cached like domain lookups: a scanner cannot turn
// into one Sheets read per try. A renamed guest shows the new name within a minute.
const GUEST_HIT_TTL_MS = 60 * 1000;
const GUEST_MISS_TTL_MS = 20 * 1000;
const guestCache = new TtlCache<{ names: string | null }>(GUEST_HIT_TTL_MS, 1000);

async function findPublishedCoupleBySlug(slug: string) {
  const couple = await PublicSiteModel.findCoupleBySlug(slug);
  if (!couple || couple.status !== "active" || couple.website_status !== "published") {
    return null;
  }
  return couple;
}

/** The profile's image fields with the API address in front of our own paths. */
function exposeProfileUrls<T extends Record<string, unknown>>(profile: T): T {
  const out: Record<string, unknown> = { ...profile };
  for (const field of ["cover_photo_url", "venue_image_url", "ceremony_image_url", "reception_image_url"]) {
    if (typeof out[field] === "string") out[field] = toPublicUrl(out[field] as string);
  }
  return out as T;
}

async function loadSite(slug: string): Promise<CachedSite> {
  const couple = await findPublishedCoupleBySlug(slug);
  if (!couple) return { site: null, coupleId: null, actorSheetId: null };

  const actorSheetId = couple.actor_sheet_id as string;
  const [profile, sections] = await Promise.all([
    PublicSiteModel.findProfile(actorSheetId),
    PublicSiteModel.findSections(actorSheetId),
  ]);

  const template = profile?.site_template_id
    ? await PublicSiteModel.findTemplateById(profile.site_template_id as string)
    : null;

  return {
    coupleId: couple.couple_id as string,
    actorSheetId,
    site: {
      couple: {
        partner1_name: couple.partner1_name ?? null,
        partner2_name: couple.partner2_name ?? null,
        wedding_date: couple.wedding_date ?? null,
        slug: couple.slug,
      },
      profile: profile ? exposeProfileUrls(profile) : null,
      template: template ?? null,
      sections: sections.filter((s) => s.enabled).map((s) => (s.content == null ? s : { ...s, content: publicMediaUrls(s.content) })),
    },
  };
}

export const PublicSiteService = {
  /**
   * Cached per slug (see public-site.cache.ts). The cached body never contains
   * anything guest-submitted, so RSVPs don't need to invalidate it; every
   * couple/admin write that changes it does (see the invalidate* call sites).
   */
  /** The cached entry (site body + couple/sheet ids) — shared with other public modules. */
  resolve(slug: string) {
    return PublicSiteCache.getOrLoad(slug, () => loadSite(slug));
  },

  /** Slug of the published site mapped to a custom domain, or null (unknown host, unpublished). */
  async slugForDomain(domain: string): Promise<string | null> {
    const entry = await domainCache.getOrLoad(
      domain,
      async () => {
        const couple = await PublicSiteModel.findCoupleByDomain(domain);
        const published = couple && couple.status === "active" && couple.website_status === "published";
        return { slug: published ? ((couple.slug as string) ?? null) : null };
      },
      (e) => (e.slug ? DOMAIN_HIT_TTL_MS : DOMAIN_MISS_TTL_MS),
    );
    return entry.slug;
  },

  /** The names an invitation code stands for ("guest,plus-one"), or null (unknown code, unpublished site). */
  async guestNamesByCode(slug: string, code: string): Promise<string | null> {
    const entry = await guestCache.getOrLoad(
      `${slug}:${code}`,
      async () => {
        const site = await PublicSiteCache.getOrLoad(slug, () => loadSite(slug));
        if (!site.site || !site.actorSheetId) return { names: null };
        const guest = await PublicSiteModel.findGuestByInviteCode(site.actorSheetId, code);
        return { names: guest ? inviteNames(guest) || null : null };
      },
      (e) => (e.names ? GUEST_HIT_TTL_MS : GUEST_MISS_TTL_MS),
    );
    return entry.names;
  },

  async getSite(slug: string) {
    const entry = await PublicSiteCache.getOrLoad(slug, () => loadSite(slug));
    return entry.site;
  },

  /** Returns `false` if the site isn't published (caller should 404), `true` on success. */
  async submitRsvp(slug: string, input: RsvpSubmissionInput) {
    // Resolve the couple through the same cache the page uses, so a burst of RSVPs
    // doesn't re-read couples/profile/sections once per guest.
    const entry = await PublicSiteCache.getOrLoad(slug, () => loadSite(slug));
    if (!entry.site || !entry.actorSheetId) return false;

    const actorSheetId = entry.actorSheetId;
    const status = input.attending ? "confirmed" : "declined";
    const data = {
      status,
      plus_one: input.plusOne,
      notes: input.message || undefined,
      confirmed_date: new Date().toISOString(),
    };

    const existing = await PublicSiteModel.findGuestByName(actorSheetId, input.name);
    if (existing) {
      await PublicSiteModel.updateGuest(actorSheetId, existing.guest_id as string, data);
    } else {
      await PublicSiteModel.createGuest(actorSheetId, {
        guest_id: randomUUID(),
        name: input.name,
        ...data,
      });
    }
    return true;
  },
};
