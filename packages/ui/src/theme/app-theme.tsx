import { ActiveTheme } from "./active-theme.tsx";
import { fetchActiveTheme, type ThemeScope } from "./active-theme-api.ts";
import { themeBootScript } from "./boot-script.ts";
import { BUILD_STYLE_ID, buildThemeStyle } from "./theme-tokens.ts";

// Runs at build time (static export), so it is only the first paint for a new visitor.
async function buildTimeStyle(apiUrl: string, scope: ThemeScope): Promise<string | null> {
  try {
    const tokens = await fetchActiveTheme(apiUrl, scope, { next: { revalidate: 60 } } as RequestInit);
    return tokens ? buildThemeStyle(tokens) : null;
  } catch {
    return null;
  }
}

/**
 * The admin-chosen app theme: the one active at build time, then the cached one before paint, then
 * the current one from the API. Put it first in <body> and set `suppressHydrationWarning` on <html>.
 */
export async function AppTheme({ apiUrl, scope }: { apiUrl: string; scope: ThemeScope }) {
  const style = await buildTimeStyle(apiUrl, scope);

  return (
    <>
      {style && (
        <style id={BUILD_STYLE_ID} suppressHydrationWarning>
          {style}
        </style>
      )}
      <script dangerouslySetInnerHTML={{ __html: themeBootScript(scope) }} />
      <ActiveTheme apiUrl={apiUrl} scope={scope} />
    </>
  );
}
