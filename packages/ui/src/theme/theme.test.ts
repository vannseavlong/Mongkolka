import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { buildThemeStyle, cssVarName, parseTokens, type ThemeTokens } from "./theme-tokens.ts";
import { syncTheme } from "./sync-theme.ts";
import { fetchActiveTheme } from "./active-theme-api.ts";
import { themeBootScript } from "./boot-script.ts";

function fakes(cached?: string) {
  const data = new Map<string, string>(cached === undefined ? [] : [["k", cached]]);
  const vars = new Map<string, string>();
  return {
    data,
    vars,
    store: {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => void data.set(key, value),
      removeItem: (key: string) => void data.delete(key),
    },
    target: {
      setProperty: (name: string, value: string | null) => void vars.set(name, value ?? ""),
      removeProperty: (name: string) => {
        vars.delete(name);
        return "";
      },
    },
  };
}

const run = (f: ReturnType<typeof fakes>, load: () => Promise<ThemeTokens | null>) =>
  syncTheme({ key: "k", store: f.store, target: f.target, load });

describe("theme tokens", () => {
  it("maps token names to CSS variables", () => {
    assert.equal(cssVarName("primaryForeground"), "--primary-foreground");
    assert.equal(buildThemeStyle({ cardForeground: "#fff" }), ":root { --card-foreground: #fff; }");
  });

  it("drops values that could break out of the declaration", () => {
    assert.deepEqual(parseTokens({ primary: "#000", ring: "red;} body{display:none", "a b": "#111", muted: 3 }), { primary: "#000" });
    assert.equal(parseTokens(null), null);
    assert.equal(parseTokens(["#000"]), null);
    assert.equal(parseTokens({}), null);
  });
});

describe("syncTheme", () => {
  it("applies and remembers the active theme", async () => {
    const f = fakes();
    await run(f, async () => ({ primary: "#111" }));
    assert.equal(f.vars.get("--primary"), "#111");
    assert.equal(f.data.get("k"), '{"primary":"#111"}');
  });

  it("shows the cached theme before the API answers", async () => {
    const f = fakes('{"primary":"#222"}');
    await run(f, async () => {
      assert.equal(f.vars.get("--primary"), "#222");
      return { accent: "#333" };
    });
    assert.deepEqual([...f.vars], [["--accent", "#333"]]);
  });

  it("keeps the cached theme when the API fails", async () => {
    const f = fakes('{"primary":"#222"}');
    await run(f, async () => {
      throw new Error("down");
    });
    assert.equal(f.vars.get("--primary"), "#222");
    assert.ok(f.data.has("k"));
  });

  it("clears overrides and cache when no theme is active", async () => {
    const f = fakes('{"primary":"#222"}');
    await run(f, async () => null);
    assert.equal(f.vars.size, 0);
    assert.equal(f.data.has("k"), false);
  });

  it("ignores a broken cache and a missing store", async () => {
    const f = fakes("not json");
    await run(f, async () => ({ primary: "#444" }));
    assert.equal(f.vars.get("--primary"), "#444");
    await syncTheme({ key: "k", store: null, target: f.target, load: async () => ({ primary: "#555" }) });
    assert.equal(f.vars.get("--primary"), "#555");
  });
});

describe("values", () => {
  it("rejects unfinished or comment-like values and keeps normal colours", () => {
    const ok = { a: "rgba(59, 59, 59, 0.12)", b: "oklch(0.7 0.1 20 / 50%)", c: "color-mix(in oklab, var(--primary) 12%, white)" };
    assert.deepEqual(parseTokens({ ...ok, d: "rgb(1, 2, 3", e: "red /*", f: '"red', g: "a)(" }), ok);
  });
});

describe("override flag", () => {
  it("follows whether a runtime theme is applied", async () => {
    const f = fakes('{"primary":"#222"}');
    const seen: boolean[] = [];
    await syncTheme({ key: "k", store: f.store, target: f.target, load: async () => null, onOverride: (on) => seen.push(on) });
    assert.deepEqual(seen, [true, false]);
  });
});

describe("fetchActiveTheme", () => {
  const answer = async (status: number, body: string) => {
    const original = globalThis.fetch;
    globalThis.fetch = async () => new Response(body, { status });
    try {
      return await fetchActiveTheme("http://api", "web");
    } finally {
      globalThis.fetch = original;
    }
  };

  it("returns tokens, or null when there is no theme or no usable colour", async () => {
    assert.deepEqual(await answer(200, '{"tokens":{"primary":"#111"}}'), { primary: "#111" });
    assert.equal(await answer(200, '{"tokens":{}}'), null);
    assert.equal(await answer(404, '{"error":"No active theme"}'), null);
  });

  it("throws on other failures, including a foreign 404", async () => {
    await assert.rejects(answer(404, "<html>Not found</html>"));
    await assert.rejects(answer(500, "{}"));
  });
});

describe("boot script", () => {
  const boot = (cached: string | null) => {
    const vars = new Map<string, string>();
    const style = { media: "" };
    const document = {
      documentElement: { style: { setProperty: (name: string, value: string) => void vars.set(name, value) } },
      getElementById: () => style,
    };
    const localStorage = { getItem: (key: string) => (key === "mongkolka:theme:web" ? cached : null) };
    new Function("document", "localStorage", themeBootScript("web"))(document, localStorage);
    return { vars, style };
  };

  it("applies the cached theme and switches the build-time one off", () => {
    const { vars, style } = boot('{"cardForeground":"#111"}');
    assert.deepEqual([...vars], [["--card-foreground", "#111"]]);
    assert.equal(style.media, "not all");
  });

  it("does nothing without a usable cache", () => {
    for (const cached of [null, "not json", "{}"]) {
      const { vars, style } = boot(cached);
      assert.equal(vars.size, 0);
      assert.equal(style.media, "");
    }
  });
});
