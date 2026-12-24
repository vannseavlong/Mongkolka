import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { parsePhotoStorage } from "./env.js";

describe("PHOTO_STORAGE", () => {
  it("accepts the known drivers and defaults to local", () => {
    assert.deepEqual([undefined, "", " ", "local", "s3", "drive"].map(parsePhotoStorage), ["local", "local", "local", "local", "s3", "drive"]);
  });
  it("throws a clear message for anything else", () => {
    assert.throws(() => parsePhotoStorage("gdrive"), /PHOTO_STORAGE must be one of local, s3, drive \(got "gdrive"\)/);
    assert.throws(() => parsePhotoStorage("Drive"), /must be one of/);
  });
});
