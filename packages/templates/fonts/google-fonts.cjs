/**
 * What `next/font/google` reads instead of calling Google (NEXT_FONT_GOOGLE_MOCKED_RESPONSES, set in the next.config.ts
 * of apps/web and apps/couple): Google's CSS per URL, with each font file as a path into ./files.
 */
const path = require("node:path");
const stored = require("./google-fonts.json");

// Next reads a font from disk only when its path starts with "/", so on Windows the drive letter ("C:") is left out.
const dir = path.join(__dirname, "files").replace(/^[A-Za-z]:/, "").replaceAll("\\", "/");

module.exports = Object.fromEntries(Object.entries(stored).map(([url, css]) => [url, css.replaceAll("url(./", `url(${dir}/`)]));
