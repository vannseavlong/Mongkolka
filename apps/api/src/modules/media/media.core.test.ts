import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { createMediaCore } from "./media.core.js";

const FILE = "1AbCdEfGhIjKlMnOp";
const PLATFORM_FILE = "1PlAtFoRmFiLeXyZ";

/** couple "a" owns FILE; any other couple's token cannot see it, like a real drive.file grant. */
function setup(mime = "image/jpeg", couplesOn = true, platformName = "c1.a.jpg") {
  const reads: string[] = [];
  const serve = createMediaCore({
    couples: couplesOn ? {
      isConnected: async (c) => c === "a" || c === "b" || c === "platform",
      drive: {
        async stat(c, id) { return c === "a" && id === FILE ? { mimeType: mime, size: 3, etag: "md5x" } : null; },
        async read(c, id) { reads.push(`${c}/${id}`); return Readable.from([Buffer.from("abc")]); },
      },
    } : null,
    platform: {
      async stat(id) { return id === PLATFORM_FILE ? { name: platformName, mimeType: mime, size: 3, etag: "md5p" } : null; },
      async read(id) { reads.push(`platform:${id}`); return Readable.from([Buffer.from("abc")]); },
    },
  });
  return { serve, reads };
}

describe("media core", () => {
  it("streams the owner's image with its ETag", async () => {
    const { serve } = setup();
    const r = await serve("a", FILE);
    assert.equal(r.status, 200);
    if (r.status === 200) assert.deepEqual([r.mimeType, r.size, r.etag], ["image/jpeg", 3, '"md5x"']);
  });

  it("answers 304 without reading the file when the ETag matches", async () => {
    const { serve, reads } = setup();
    assert.equal((await serve("a", FILE, '"md5x"')).status, 304);
    assert.equal(reads.length, 0);
  });

  it("hides pictures in the platform's Drive that no couple uploaded", async () => {
    for (const name of ["Family photo.jpg", "logo", "platform.a.jpg"]) {
      const { serve, reads } = setup("image/jpeg", true, name);
      assert.deepEqual([(await serve("platform", PLATFORM_FILE)).status, reads.length], [404, 0], name);
    }
  });

  it("does not let couple B read couple A's file", async () => {
    const { serve, reads } = setup();
    assert.equal((await serve("b", FILE)).status, 404);
    assert.equal(reads.length, 0);
  });

  it("404s unknown ids, unconnected couples, malformed ids and non-image files", async () => {
    const { serve } = setup();
    assert.equal((await serve("a", "1UnknownUnknown00")).status, 404);
    assert.equal((await serve("nobody", FILE)).status, 404);
    assert.equal((await serve("a", "../etc/passwd")).status, 404);
    assert.equal((await serve("a/../b", FILE)).status, 404);
    assert.equal((await setup("text/html").serve("a", FILE)).status, 404);
    assert.equal((await setup("application/pdf").serve("a", FILE)).status, 404);
  });

  it("serves platform images, also when couples' own Drives are switched off", async () => {
    for (const couplesOn of [true, false]) {
      const { serve, reads } = setup("image/webp", couplesOn);
      const r = await serve("platform", PLATFORM_FILE);
      assert.equal(r.status, 200);
      if (r.status === 200) assert.deepEqual([r.mimeType, r.etag], ["image/webp", '"md5p"']);
      assert.deepEqual(reads, [`platform:${PLATFORM_FILE}`]);
      assert.equal((await serve("platform", PLATFORM_FILE, '"md5p"')).status, 304);
    }
    assert.equal((await setup("image/jpeg", false).serve("a", FILE)).status, 404);
  });

  it("never reads the platform's spreadsheets or other files, and answers like a missing file", async () => {
    const missing = await setup().serve("platform", "1UnknownUnknown00");
    for (const mime of ["application/vnd.google-apps.spreadsheet", "application/vnd.google-apps.folder", "text/html", "image/svg+xml"]) {
      const { serve, reads } = setup(mime);
      assert.deepEqual(await serve("platform", PLATFORM_FILE), missing);
      assert.deepEqual(await serve("platform", PLATFORM_FILE, '"md5p"'), missing);
      assert.equal(reads.length, 0);
    }
    assert.equal((await setup().serve("platform", "../etc/passwd")).status, 404);
  });

  it("keeps platform and couple files apart", async () => {
    const { serve } = setup();
    assert.equal((await serve("platform", FILE)).status, 404);
    assert.equal((await serve("a", PLATFORM_FILE)).status, 404);
  });
});
