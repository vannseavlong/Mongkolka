import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  GIVE_UP_MS,
  PROGRESS_CAP,
  QUIET_MS,
  canRetry,
  estimatedProgress,
  isRetryable,
  loaderLanguage,
  retryDelayMs,
  waitStage,
} from "./wake-wait.ts";

describe("waiting for the server to wake", () => {
  it("shows only the logo at first, then the loading word, then Try again", () => {
    assert.equal(waitStage(0), "quiet");
    assert.equal(waitStage(QUIET_MS - 1), "quiet");
    assert.equal(waitStage(QUIET_MS), "loading");
    assert.equal(waitStage(45_000), "loading");
    assert.equal(waitStage(GIVE_UP_MS), "slow");
  });

  it("the bar grows with time but never reaches 100 on its own", () => {
    assert.equal(estimatedProgress(0), 0);
    assert.equal(estimatedProgress(-5), 0);
    assert.equal(estimatedProgress(Number.NaN), 0);
    const at = [1_000, 10_000, 30_000, 60_000, 90_000].map(estimatedProgress);
    for (let i = 1; i < at.length; i++) assert.ok(at[i] > at[i - 1], `progress rises: ${at}`);
    assert.ok(estimatedProgress(10 * 60_000) <= PROGRESS_CAP);
  });

  it("retries only when the server was unreachable or still starting", () => {
    assert.equal(isRetryable(null), true);
    for (const s of [502, 503, 504]) assert.equal(isRetryable(s), true);
    for (const s of [400, 401, 404, 429, 500]) assert.equal(isRetryable(s), false);
  });

  it("backs off 1, 2, 4, then 8 s, and stops before the give-up time", () => {
    assert.deepEqual([1, 2, 3, 4, 5, 9].map(retryDelayMs), [1_000, 2_000, 4_000, 8_000, 8_000, 8_000]);
    assert.equal(canRetry(0, 1), true);
    assert.equal(canRetry(GIVE_UP_MS - 8_000, 4), false);
    assert.equal(canRetry(GIVE_UP_MS - 8_001, 4), true);
  });

  it("follows ?lang= and shows both languages when the link has none", () => {
    assert.equal(loaderLanguage("en"), "en");
    assert.equal(loaderLanguage("kh"), "kh");
    assert.equal(loaderLanguage(null), "both");
    assert.equal(loaderLanguage("fr"), "both");
  });
});
