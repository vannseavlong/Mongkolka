import { BUILD_STYLE_ID, cacheKey } from "./theme-tokens.ts";

/**
 * Inline script that applies the cached theme before the first paint, so returning visitors do not
 * see the build-time colours first. It cannot import, so it repeats the basic checks of `parseTokens`
 * on a cache that only `syncTheme` writes (already parsed).
 */
export function themeBootScript(scope: string): string {
  return `try{var t=JSON.parse(localStorage.getItem(${JSON.stringify(cacheKey(scope))})),n=0;for(var k in t){var v=t[k];if(/^[a-zA-Z]+$/.test(k)&&typeof v==="string"&&!/[;{}<>]/.test(v)){document.documentElement.style.setProperty("--"+k.replace(/([A-Z])/g,"-$1").toLowerCase(),v);n++}}var s=document.getElementById("${BUILD_STYLE_ID}");if(n&&s)s.media="not all"}catch(e){}`;
}
