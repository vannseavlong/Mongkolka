import fs from "node:fs";
import path from "node:path";
import { createSheetAdapter, DriveStorageAdapter, type TokenStore } from "longcelot-sheet-db";
import { env } from "./env.js";

import usersSchema from "../../schemas/admin/users.js";
import credentialsSchema from "../../schemas/admin/credentials.js";
import schemaVersionsSchema from "../../schemas/admin/schema_versions.js";
import couplesSchema from "../../schemas/admin/couples.js";
import coupleMembersSchema from "../../schemas/admin/couple_members.js";
import vendorsSchema from "../../schemas/admin/vendors.js";
import vendorCategoriesSchema from "../../schemas/admin/vendor_categories.js";
import siteTemplatesSchema from "../../schemas/admin/site_templates.js";
import themesSchema from "../../schemas/admin/themes.js";
import statsSchema from "../../schemas/admin/stats.js";
import contactMessagesSchema from "../../schemas/admin/contact_messages.js";
import sectionComponentsSchema from "../../schemas/admin/section_components.js";
import bookingsSchema from "../../schemas/admin/bookings.js";
import platformSettingsSchema from "../../schemas/admin/platform_settings.js";
import coupleDriveConnectionsSchema from "../../schemas/admin/couple_drive_connections.js";
import assistRequestsSchema from "../../schemas/admin/assist_requests.js";
import assistLogSchema from "../../schemas/admin/assist_log.js";
import serviceRequestsSchema from "../../schemas/admin/service_requests.js";

import coupleProfileSchema from "../../schemas/couple/profile.js";
import websiteSectionsSchema from "../../schemas/couple/website_sections.js";
import guestsSchema from "../../schemas/couple/guests.js";
import budgetCategoriesSchema from "../../schemas/couple/budget_categories.js";
import checklistItemsSchema from "../../schemas/couple/checklist_items.js";
import milestonesSchema from "../../schemas/couple/milestones.js";
import guestPhotosSchema from "../../schemas/couple/guest_photos.js";
import guestWishesSchema from "../../schemas/couple/guest_wishes.js";
import websiteAssetsSchema from "../../schemas/couple/website_assets.js";

import vendorProfileSchema from "../../schemas/vendor/profile.js";
import portfolioItemsSchema from "../../schemas/vendor/portfolio_items.js";
import servicesSchema from "../../schemas/vendor/services.js";

function loadTokens(): unknown {
  const tokenFile = path.resolve(process.cwd(), env.LSDB_TOKENS_FILE);
  if (!fs.existsSync(tokenFile)) return undefined;
  return JSON.parse(fs.readFileSync(tokenFile, "utf-8"));
}

const adminTokens = loadTokens();

/** The platform account's refresh token, for reading its Drive files (see services/drive/platform-drive.runtime.ts). */
export function adminRefreshToken(): string {
  const token = (adminTokens as { refresh_token?: unknown } | undefined)?.refresh_token;
  if (typeof token !== "string" || !token) throw new Error("No admin Google refresh token (see LSDB_TOKENS_FILE)");
  return token;
}

// The Drive token store needs the couple_drive_connections model, which needs this file, so it is
// registered after startup by services/drive/drive.runtime.ts. Until then (and for every id that
// is not a drive: actor) it answers null, which is lsdb's pre-existing behaviour.
let driveTokenStore: TokenStore | undefined;
export function setDriveTokenStore(store: TokenStore) {
  driveTokenStore = store;
}

export const adapter = createSheetAdapter({
  adminSheetId: env.ADMIN_SHEET_ID,
  credentials: {
    clientId: env.GOOGLE_CLIENT_ID,
    clientSecret: env.GOOGLE_CLIENT_SECRET,
    redirectUri: env.GOOGLE_REDIRECT_URI,
  },
  tokens: adminTokens,
  onSchemaMismatch: "warn",
  // Default is 2s; every authenticated request re-resolves its actor via 2-3
  // reads of the same admin tables (users/couples/couple_members/vendors),
  // which burns through Sheets' per-minute read quota fast under normal
  // traffic. Widening this is the package's own recommended fix for a
  // read-heavy app (see README "Read caching"); writes still invalidate the
  // affected tab immediately, so this only delays visibility of changes made
  // outside this adapter instance (e.g. a human editing the sheet directly).
  cache: { ttlMs: 15_000 },
  // Lets adapter.upload()/deleteFile() write into an actor's own Drive when the token store has
  // their tokens (here: drive:<coupleId> actors only). See services/drive/.
  storage: new DriveStorageAdapter(),
  tokenStore: {
    get: async (actorId) => (driveTokenStore ? driveTokenStore.get(actorId) : null),
    set: async (actorId, tokens) => driveTokenStore?.set(actorId, tokens),
  },
});

adapter.registerSchemas([
  usersSchema,
  credentialsSchema,
  schemaVersionsSchema,
  couplesSchema,
  coupleMembersSchema,
  vendorsSchema,
  vendorCategoriesSchema,
  siteTemplatesSchema,
  themesSchema,
  statsSchema,
  contactMessagesSchema,
  sectionComponentsSchema,
  bookingsSchema,
  platformSettingsSchema,
  coupleDriveConnectionsSchema,
  assistRequestsSchema,
  assistLogSchema,
  serviceRequestsSchema,
  coupleProfileSchema,
  websiteSectionsSchema,
  guestsSchema,
  budgetCategoriesSchema,
  checklistItemsSchema,
  milestonesSchema,
  guestPhotosSchema,
  guestWishesSchema,
  websiteAssetsSchema,
  vendorProfileSchema,
  portfolioItemsSchema,
  servicesSchema,
]);

// withContext() starts an async schema-version check (one `schema_versions` read per
// registered table) every time it's called. Models call these helpers once per query,
// so building a fresh context each time multiplied Sheets reads by ~6 and blew through
// the per-minute quota on a single page view. Contexts here are immutable (fixed
// userId/actor/sheet), so one instance per sheet is safe to share across requests.
type Ctx = ReturnType<typeof adapter.withContext>;
const MAX_CACHED_CONTEXTS = 500;
const contexts = new Map<string, Ctx>();

function memoContext(actor: "admin" | "couple" | "vendor", actorSheetId: string): Ctx {
  const key = `${actor}:${actorSheetId}`;
  const hit = contexts.get(key);
  if (hit) return hit;
  if (contexts.size >= MAX_CACHED_CONTEXTS) contexts.clear();
  const ctx = adapter.withContext({ userId: "system", actor, actorSheetId });
  contexts.set(key, ctx);
  return ctx;
}

export function adminContext() {
  return memoContext("admin", env.ADMIN_SHEET_ID);
}

export function coupleContext(actorSheetId: string) {
  return memoContext("couple", actorSheetId);
}

export function vendorContext(actorSheetId: string) {
  return memoContext("vendor", actorSheetId);
}
