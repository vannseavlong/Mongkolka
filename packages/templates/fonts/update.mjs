/**
 * Downloads the Google Fonts CSS and files that apps/web and apps/couple use into this folder.
 *   node packages/templates/fonts/update.mjs            refresh every stored font
 *   node packages/templates/fonts/update.mjs <css url>  add one; a build names the URL it misses ("Missing mocked response for URL")
 */
import { createHash } from "node:crypto";
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

const DIR = import.meta.dirname;
const FILES = path.join(DIR, "files");
const MANIFEST = path.join(DIR, "google-fonts.json");
// Google picks the file format from the browser; this is the one next/font sends, so the files are the same woff2.
const USER_AGENT = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/104.0.0.0 Safari/537.36";

async function get(url) {
  const res = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
  if (!res.ok) throw new Error(`${url} answered ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

const stored = JSON.parse(await readFile(MANIFEST, "utf8").catch(() => "{}"));
const added = process.argv.slice(2);
const urls = [...new Set([...Object.keys(stored), ...added])].sort();
const manifest = {};
const files = new Map();

for (const url of urls) {
  let css = (await get(url)).toString("utf8");
  for (const src of new Set([...css.matchAll(/src: url\((.+?)\)/g)].map((m) => m[1]))) {
    const body = await get(src);
    // Google now and then answers with links to another format; storing those is what broke builds.
    if (body.subarray(0, 4).toString("latin1") !== "wOF2") throw new Error(`Not a woff2 file, run this again: ${src}`);
    const name = `${createHash("sha256").update(body).digest("hex").slice(0, 16)}.woff2`;
    files.set(name, body);
    css = css.replaceAll(src, `./${name}`);
  }
  manifest[url] = css;
}

// Only written once everything arrived, so a failed run leaves the stored fonts as they were.
await mkdir(FILES, { recursive: true });
for (const [name, body] of files) await writeFile(path.join(FILES, name), body);
await writeFile(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`);
for (const name of await readdir(FILES)) if (!files.has(name)) await rm(path.join(FILES, name));
console.log(`${urls.length} fonts, ${files.size} files`);
