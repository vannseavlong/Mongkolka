import { describe, it } from "node:test";
import assert from "node:assert/strict";
import type { PhotoStorage } from "../storage/storage.types.js";
import { createCoupleStorage, driveFolderFor } from "./couple-storage.js";
import { DriveNotConnectedError } from "./drive-errors.js";
import type { DriveGateway } from "./drive.gateway.js";
import { buildMediaUrl, parseMediaUrl } from "./media-url.js";

const API = "https://api.test";
const FILE = "1AbCdEfGhIjKlMnOp";
const KEY = "couples/c1/assets/a.jpg";
const BODY = Buffer.from("x");
/** The shape googleapis throws. */
const googleError = (status: number, reason: string) => ({ status, response: { data: { error: { errors: [{ reason }] } } } });

function setup(opts: { connected?: boolean; uploadError?: unknown; folderError?: unknown; removeError?: unknown } = {}) {
  const calls = { fallbackPut: [] as string[], fallbackDelete: [] as string[], uploads: [] as unknown[], removed: [] as string[], flagged: [] as string[] };
  const fallback: PhotoStorage = {
    async put(key) { calls.fallbackPut.push(key); return `${API}/uploads/${key}`; },
    async delete(key) { calls.fallbackDelete.push(key); },
  };
  const drive = {
    async upload(_c: string, f: unknown) { if (opts.uploadError) throw opts.uploadError; if (opts.folderError && (f as { folder: string }).folder.startsWith("Mongkolka/")) throw opts.folderError; calls.uploads.push(f); return FILE; },
    async remove(_c: string, id: string) { if (opts.removeError) throw opts.removeError; calls.removed.push(id); },
  } as unknown as DriveGateway;
  const storage = createCoupleStorage({
    coupleId: "c1", older: fallback, drive, publicApiUrl: API, log: () => {},
    isConnected: async () => opts.connected ?? true,
    markNeedsReconnect: async (c) => { calls.flagged.push(c); },
  });
  return { storage, calls };
}

describe("couple storage", () => {
  it("stores connected couples' files in Drive and returns a /media URL", async () => {
    const { storage, calls } = setup();
    const url = await storage.put("couples/c1/assets/a.jpg", Buffer.from("x"), "image/jpeg");
    assert.equal(url, `${API}/media/c1/${FILE}`);
    assert.equal(calls.fallbackPut.length, 0);
    assert.deepEqual(calls.uploads[0], { filename: "a.jpg", mimeType: "image/jpeg", folder: "Mongkolka/assets", body: Buffer.from("x") });
  });

  it("refuses the upload when the couple is not connected, and keeps no copy elsewhere", async () => {
    const { storage, calls } = setup({ connected: false });
    await assert.rejects(storage.put(KEY, BODY, "image/jpeg"), DriveNotConnectedError);
    assert.deepEqual([calls.uploads.length, calls.fallbackPut.length], [0, 0]);
  });

  it("asks for a new connection when Google revoked the grant", async () => {
    const { storage, calls } = setup({ uploadError: new Error("invalid_grant") });
    await assert.rejects(storage.put(KEY, BODY, "image/jpeg"), DriveNotConnectedError);
    assert.deepEqual([calls.flagged, calls.fallbackPut.length], [["c1"], 0]);
  });

  it("uses a folder of its own when Google refuses the existing one, still in the couple's Drive", async () => {
    for (const folderError of [{ code: 404 }, googleError(403, "appNotAuthorizedToFile")]) {
      const { storage, calls } = setup({ folderError });
      assert.equal(await storage.put(KEY, BODY, "image/jpeg"), `${API}/media/c1/${FILE}`);
      assert.equal((calls.uploads[0] as { folder: string }).folder, "Mongkolka photos/assets");
    }
  });

  it("does not try another folder when the Drive is full", async () => {
    const { storage, calls } = setup({ folderError: googleError(403, "storageQuotaExceeded") });
    await assert.rejects(storage.put(KEY, BODY, "image/jpeg"));
    assert.equal(calls.uploads.length, 0);
  });

  it("reports any other Drive error without flagging or saving elsewhere", async () => {
    const { storage, calls } = setup({ uploadError: new Error("quota") });
    await assert.rejects(storage.put(KEY, BODY, "image/jpeg"), /quota/);
    assert.deepEqual([calls.flagged.length, calls.fallbackPut.length], [0, 0]);
  });

  it("deletes Drive files by media URL and other files through the default driver", async () => {
    const { storage, calls } = setup();
    await storage.delete("k", `${API}/media/c1/${FILE}`);
    assert.deepEqual(calls.removed, [FILE]);
    await storage.delete("couples/c1/assets/old.jpg", `${API}/uploads/couples/c1/assets/old.jpg`);
    assert.deepEqual(calls.fallbackDelete, ["couples/c1/assets/old.jpg"]);
  });

  it("never deletes another couple's media URL from Drive", async () => {
    const { storage, calls } = setup();
    await storage.delete("k", `${API}/media/other/${FILE}`);
    assert.equal(calls.removed.length, 0);
  });

  it("swallows a missing file and a failing Drive delete", async () => {
    await setup({ removeError: { code: 404 } }).storage.delete("k", `${API}/media/c1/${FILE}`);
    await setup({ removeError: new Error("offline") }).storage.delete("k", `${API}/media/c1/${FILE}`);
  });
});

describe("helpers", () => {
  it("builds folders from keys", () => {
    assert.equal(driveFolderFor("couples/c1/assets/a.jpg"), "Mongkolka/assets");
    assert.equal(driveFolderFor("couples/c1/guest-photos/a.jpg"), "Mongkolka/guest-photos");
    assert.equal(driveFolderFor("a.jpg"), "Mongkolka");
  });
  it("round-trips media urls and rejects junk", () => {
    assert.equal(parseMediaUrl(buildMediaUrl(API, "c1", FILE), "c1"), FILE);
    assert.equal(parseMediaUrl(buildMediaUrl(API, "c1", FILE), "c2"), null);
    assert.equal(parseMediaUrl(`${API}/media/c1/../x`, "c1"), null);
    assert.equal(parseMediaUrl(undefined, "c1"), null);
  });
});
