/** Pure rules for the admin-chosen app theme: token names, CSS variable names and which values are usable. */

export type ThemeTokens = Record<string, string>;

/** The <style> holding the build-time theme; switched off while a runtime theme is applied. */
export const BUILD_STYLE_ID = "build-theme";

export function cacheKey(scope: string): string {
  return `mongkolka:theme:${scope}`;
}

function isSafeValue(value: string): boolean {
  if (value === "" || /[;{}<>"'\\]|\/\*/.test(value)) return false;
  let depth = 0;
  for (const char of value) {
    if (char === "(") depth += 1;
    if (char === ")" && --depth < 0) return false;
  }
  return depth === 0;
}

export function cssVarName(token: string): string {
  return `--${token.replace(/([A-Z])/g, "-$1").toLowerCase()}`;
}

/** Keeps only plain `name: value` pairs, so a bad or tampered payload cannot add CSS rules. */
export function parseTokens(input: unknown): ThemeTokens | null {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const entries = Object.entries(input).filter(
    (entry): entry is [string, string] =>
      /^[a-zA-Z]+$/.test(entry[0]) && typeof entry[1] === "string" && isSafeValue(entry[1]),
  );
  return entries.length ? Object.fromEntries(entries) : null;
}

export function buildThemeStyle(tokens: ThemeTokens): string {
  const declarations = Object.entries(tokens)
    .map(([token, value]) => `${cssVarName(token)}: ${value};`)
    .join(" ");
  return `:root { ${declarations} }`;
}
