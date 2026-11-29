/**
 * Syncs couple table schemas (new columns) to the sheets of ACTIVE couples only
 * (`lsdb sync --all-users` cannot filter, so it also touches suspended couples and vendors).
 *
 *   pnpm --filter api exec tsx scripts/sync-active-couples.ts <table[,table]>          # dry run, writes nothing
 *   pnpm --filter api exec tsx scripts/sync-active-couples.ts <table[,table]> --apply  # add missing columns
 *
 * Run `npx lsdb sync --table <table>` first so the admin sheet is current. Only appends columns and
 * never removes anything. Writes to the sheets of the ADMIN_SHEET_ID in `.env`.
 */
import "dotenv/config";
import { env } from "../src/config/env.js";
import { coupleContext } from "../src/config/database.js";
import { CouplesModel } from "../src/modules/couples/couples.model.js";
import { selectSeedTargets } from "../src/utils/seed-targets.js";

import profile from "../schemas/couple/profile.js";
import websiteSections from "../schemas/couple/website_sections.js";
import guests from "../schemas/couple/guests.js";
import budgetCategories from "../schemas/couple/budget_categories.js";
import checklistItems from "../schemas/couple/checklist_items.js";
import milestones from "../schemas/couple/milestones.js";
import guestPhotos from "../schemas/couple/guest_photos.js";
import guestWishes from "../schemas/couple/guest_wishes.js";
import websiteAssets from "../schemas/couple/website_assets.js";

const SCHEMAS = [profile, websiteSections, guests, budgetCategories, checklistItems, milestones, guestPhotos, guestWishes, websiteAssets];

async function main() {
  const args = process.argv.slice(2);
  const apply = args.includes("--apply");
  const names = args.find((a) => !a.startsWith("--"))?.split(",").map((s) => s.trim()).filter(Boolean);
  if (!names?.length) throw new Error("usage: sync-active-couples.ts <table[,table]> [--apply]");
  const schemas = names.map((n) => {
    const s = SCHEMAS.find((x) => x.name === n);
    if (!s) throw new Error(`unknown couple table "${n}"; known: ${SCHEMAS.map((x) => x.name).join(", ")}`);
    return s;
  });

  const couples = await CouplesModel.findMany();
  const targets = selectSeedTargets(couples);
  console.log(`admin sheet: ${env.ADMIN_SHEET_ID}`);
  console.log(`${targets.length} active couples of ${couples.length}; tables: ${names.join(", ")}`);
  for (const t of targets) console.log(`  ${t.slug} (${t.coupleId})`);
  if (!apply) {
    console.log("dry run: nothing written. Add --apply to sync.");
    return;
  }

  let failed = 0;
  for (const t of targets) {
    try {
      for (const schema of schemas) await coupleContext(t.actorSheetId).syncSchema(schema);
      console.log(`${t.slug}: synced`);
    } catch (err) {
      failed++;
      console.error(`${t.slug}: ${(err as Error).message}`);
    }
  }
  if (failed) throw new Error(`${failed} couples failed`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error((err as Error).message);
    process.exit(1);
  });
