// Runs after `next build`: writes out/<slug>.html for each listed couple so a shared link shows their hero photo.
// Firebase serves that file before the "_" shell rewrite. Previews change only on the next build + deploy.
//
// Which couples: SHARE_PREVIEW_SLUGS="a-b,c-d", else apps/web/share-previews.txt (one slug per line, not in git).
import { createHash } from "node:crypto";
import sharp from "sharp";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { GENERATED_MARK, imageType, isShareableSlug, parseSlugList, sharePhotoUrl, shareText, withSharePreview } from "./share-preview-html.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "out");
// The card size Facebook, Messenger, X and Telegram all show well (1.91:1).
const SHARE_WIDTH = 1200;
const SHARE_HEIGHT = 630;
// Source photos above this are refused: they are only read here, never published.
const MAX_IMAGE_BYTES = 25 * 1024 * 1024;
// The free API host sleeps; the first request can take about a minute.
const TIMEOUT_MS = 90_000;

// Same precedence as `next build`: a value already set is never overwritten, so load the strongest file first.
for (const file of [".env.production.local", ".env.local", ".env.production", ".env"]) {
  if (existsSync(join(root, file))) process.loadEnvFile(join(root, file));
}

function listedSlugs() {
  const file = join(root, "share-previews.txt");
  return parseSlugList(process.env.SHARE_PREVIEW_SLUGS ?? (existsSync(file) ? readFileSync(file, "utf8") : ""));
}

const get = (url) => fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });

/** Copies the photo into the build, so a preview does not depend on the API being awake. */
async function copyImage(slug, photo, apiUrl, siteUrl) {
  const source = new URL(photo, apiUrl);
  // Couples can type any link: only https, or our own API (http in local development).
  if (source.protocol !== "https:" && source.origin !== new URL(apiUrl).origin) throw new Error(`photo is not https: ${source.href}`);
  const res = await get(source);
  if (!res.ok) throw new Error(`photo returned ${res.status}: ${source.href}`);
  const bytes = new Uint8Array(await res.arrayBuffer());
  if (bytes.length > MAX_IMAGE_BYTES) throw new Error(`photo is over 25 MB: ${source.href}`);
  if (!imageType(bytes)) throw new Error(`photo is not a JPEG, PNG, WebP or GIF: ${source.href}`);
  // Messenger and Facebook ignore WebP and want a known size: always publish a 1200x630 JPEG.
  const jpeg = await sharp(bytes).rotate().resize(SHARE_WIDTH, SHARE_HEIGHT, { fit: "cover", position: "attention" }).flatten({ background: "#ffffff" }).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
  // The content hash gives a new photo a new address, so platforms do not keep showing the cached one.
  const name = `${slug}-${createHash("sha256").update(bytes).digest("hex").slice(0, 8)}.jpg`;
  mkdirSync(join(out, "share"), { recursive: true });
  writeFileSync(join(out, "share", name), jpeg);
  return { url: `${siteUrl}/share/${name}`, mime: "image/jpeg", width: SHARE_WIDTH, height: SHARE_HEIGHT };
}

/** One couple's photo that cannot be read must not hold back the whole website, so the link then shows the default image. */
async function imageOrDefault(slug, photo, apiUrl, siteUrl) {
  if (!photo) return { note: " (no hero photo, default image kept)" };
  try {
    return { image: await copyImage(slug, photo, apiUrl, siteUrl), note: "" };
  } catch (err) {
    console.warn(`share preview WARNING: ${slug}: ${err instanceof Error ? err.message : err}`);
    return { note: " (photo could not be read, default image used until the next deploy)" };
  }
}

async function writePreview(slug, shell, apiUrl, siteUrl) {
  if (!isShareableSlug(slug)) throw new Error("not a couple slug");
  const target = join(out, `${slug}.html`);
  if (existsSync(target) && !readFileSync(target, "utf8").includes(GENERATED_MARK)) throw new Error("a page of the app already uses this name");
  const res = await get(`${apiUrl}/public/api/site/${slug}`);
  if (res.status === 404) return console.warn(`share preview WARNING: ${slug}: no published site with this slug, skipped`);
  if (!res.ok) throw new Error(`API returned ${res.status}`);
  const site = await res.json();
  const { image, note } = await imageOrDefault(slug, sharePhotoUrl(site), apiUrl, siteUrl);
  writeFileSync(target, withSharePreview(shell, { ...shareText(site.couple), url: `${siteUrl}/${slug}`, image }));
  console.log(`share preview: ${slug}${note}`);
}

const slugs = listedSlugs();
if (slugs.length === 0) {
  console.warn("share preview: no couples listed, every couple link shows the default image");
  process.exit(0);
}
const apiUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "");
const domain = process.env.NEXT_PUBLIC_ROOT_DOMAIN?.trim().replace(/\/+$/, "");
if (!apiUrl || !domain) {
  console.error("share preview: set NEXT_PUBLIC_API_URL and NEXT_PUBLIC_ROOT_DOMAIN");
  process.exit(1);
}
const shell = readFileSync(join(out, "_.html"), "utf8");
let failed = 0;
for (const slug of slugs) {
  try {
    await writePreview(slug, shell, apiUrl, `https://${domain}`);
  } catch (err) {
    failed += 1;
    console.error(`share preview FAILED: ${slug}: ${err instanceof Error ? err.message : err}`);
  }
}
// Only a wrong list or an API that does not answer stops the build: then every preview would be lost, and trying again helps.
if (failed > 0) process.exit(1);
