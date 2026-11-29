import { test } from "node:test";
import assert from "node:assert/strict";
import { scriptRuns } from "./text-logic";

test("scriptRuns splits a bilingual heading and keeps the separator with the run before it", () => {
  assert.deepEqual(scriptRuns("ទីតាំង / Location"), [
    { text: "ទីតាំង / ", script: "khmer" },
    { text: "Location", script: "latin" },
  ]);
});

test("scriptRuns handles one script and empty text", () => {
  assert.deepEqual(scriptRuns("Map"), [{ text: "Map", script: "latin" }]);
  assert.deepEqual(scriptRuns(""), []);
});
