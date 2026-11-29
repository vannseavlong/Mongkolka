import { cssVarName, parseTokens, type ThemeTokens } from "./theme-tokens.ts";

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;
type Target = Pick<CSSStyleDeclaration, "setProperty" | "removeProperty">;

export type SyncThemeOptions = {
  key: string;
  store: Store | null;
  target: Target;
  load: () => Promise<ThemeTokens | null>;
  /** Told whether a runtime theme is applied, so the build-time one does not fill its gaps. */
  onOverride?: (active: boolean) => void;
};

function readCache(store: Store | null, key: string): ThemeTokens | null {
  try {
    return parseTokens(JSON.parse(store?.getItem(key) ?? "null"));
  } catch {
    return null;
  }
}

function writeCache(store: Store | null, key: string, tokens: ThemeTokens | null) {
  try {
    if (tokens) store?.setItem(key, JSON.stringify(tokens));
    else store?.removeItem(key);
  } catch {
    // Storage full or blocked: the theme still applies, it is just not remembered.
  }
}

/**
 * Applies the last known theme at once, then the current one from the API. If the API fails the
 * last known colours stay; if no theme is active the overrides are dropped (build-time theme shows).
 */
export async function syncTheme({ key, store, target, load, onOverride }: SyncThemeOptions): Promise<void> {
  let applied: string[] = [];

  const apply = (tokens: ThemeTokens | null) => {
    applied.forEach((name) => target.removeProperty(name));
    applied = Object.entries(tokens ?? {}).map(([token, value]) => {
      const name = cssVarName(token);
      target.setProperty(name, value);
      return name;
    });
    onOverride?.(applied.length > 0);
  };

  apply(readCache(store, key));
  try {
    const tokens = await load();
    apply(tokens);
    writeCache(store, key, tokens);
  } catch {
    // Keep whatever is on screen.
  }
}
