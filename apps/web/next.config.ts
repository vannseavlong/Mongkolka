import { createRequire } from "node:module";
import type { NextConfig } from "next";

// Builds use the fonts stored in packages/templates/fonts. Google sometimes answers with files next/font cannot read,
// which stopped builds. A font added in layout.tsx must be stored first, see update.mjs in that folder.
// Not in `next dev`: Turbopack cannot read them, and it falls back to a system font by itself when Google fails.
if (process.env.NODE_ENV === "production") {
  process.env.NEXT_FONT_GOOGLE_MOCKED_RESPONSES = createRequire(import.meta.url).resolve("@mongkolka/templates/google-fonts");
}

// Static export so the app can be served from Firebase Hosting (free Spark plan), same as admin
// and couple. Everything live (couple sites, marketplace, templates) is client-rendered against
// the API; dynamic routes are built once with the placeholder "_" and Firebase rewrites real URLs
// to them (see firebase.json). `pnpm dev` does the same mapping in scripts/dev.mjs.
const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  transpilePackages: ["@mongkolka/ui", "@mongkolka/templates"],
};

export default nextConfig;
