import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createLocalStorage } from "../storage/local.driver.js";
import type { PhotoStorage } from "../storage/storage.types.js";
import { toPublicUrl, toStoredUrl } from "../../utils/media-url.js";
import { createCoupleStorage } from "./couple-storage.js";
import type { DriveGateway } from "./drive.gateway.js";
import { createPlatformDriveGateway, type PlatformFileInfo } from "./platform-drive.gateway.js";
import { createPlatformStorage } from "./platform-storage.js";

const API = "https://api.test";
const FILE = "1AbCdEfGhIjKlMnOp";
const KEY = "couples/c1/assets/a.jpg";
const BODY = Buffer.from("x");

interface Options {
  coupleId?: string;
  writeToDrive?: boolean;
  uploadError?: unknown;
  statError?: unknown;
  removeError?: unknown;
  info?: Partial<PlatformFileInfo> | null;
}

function setup(o: Options = {}) {
  const calls = { put: [] as string[], innerDelete: [] as string[], uploads: [] as Record<string, unknown>[], removed: [] as string[], logs: [] as string[] };
  const inner: PhotoStorage = {
    async put(key) { calls.put.push(key); return `${API}/uploads/${key}`; },
    async delete(key) { calls.innerDelete.push(key); },
  };
  const storage = createPlatformStorage({
    coupleId: o.coupleId ?? "c1",
    inner,
    writeToDrive: o.writeToDrive ?? true,
    publicApiUrl: API,
    log: (m) => calls.logs.push(m),
    drive: {
      async upload(f) { if (o.uploadError) throw o.uploadError; calls.uploads.push(f); return FILE; },
      async stat() {
        if (o.statError) throw o.statError;
        return o.info === null ? null : { name: "c1.a.jpg", mimeType: "image/jpeg", size: 1, etag: "e", ...o.info };
      },
      async remove(id) { if (o.removeError) throw o.removeError; calls.removed.push(id); },
    },
  });
  return { storage, calls };
}

describe("platform storage", () => {
  it("stores in the couple's folder of the platform Drive and returns a /media/platform URL", async () => {
    const { storage, calls } = setup();
    const url = await storage.put(KEY, BODY, "image/jpeg");
    assert.equal(url, `${API}/media/platform/${FILE}`);
    assert.deepEqual(calls.uploads, [{ filename: "c1.a.jpg", mimeType: "image/jpeg", folder: "Mongkolka uploads/c1/assets", body: BODY }]);
    assert.equal(calls.put.length, 0);
    assert.equal(toStoredUrl(url, API), `/media/platform/${FILE}`);
    assert.equal(toPublicUrl(toStoredUrl(url, API), API), url);
  });

  it("saves to the inner driver with one error log when Drive refuses", async () => {
    const { storage, calls } = setup({ uploadError: new Error("storageQuotaExceeded") });
    assert.equal(await storage.put(KEY, BODY, "image/jpeg"), `${API}/uploads/${KEY}`);
    assert.equal(calls.logs.length, 1);
    assert.match(calls.logs[0] as string, /couples\/c1\/assets\/a\.jpg.*storageQuotaExceeded/);
  });

  it("never touches Drive on upload for the local and s3 drivers", async () => {
    const { storage, calls } = setup({ writeToDrive: false });
    assert.equal(await storage.put(KEY, BODY, "image/jpeg"), `${API}/uploads/${KEY}`);
    assert.deepEqual([calls.uploads.length, calls.logs.length], [0, 0]);
  });

  it("does not make a Drive folder for the reserved id or a malformed one", async () => {
    for (const coupleId of ["platform", "../x", "a/b", "a.b"]) {
      const { storage, calls } = setup({ coupleId });
      await storage.put(KEY, BODY, "image/jpeg");
      assert.deepEqual([calls.uploads.length, calls.put.length, calls.logs.length], [0, 1, 1], coupleId);
    }
  });

  it("deletes Drive files by full or stored URL, also after switching back to another driver", async () => {
    for (const writeToDrive of [true, false]) {
      const { storage, calls } = setup({ writeToDrive });
      await storage.delete(KEY, `${API}/media/platform/${FILE}`);
      await storage.delete(KEY, `/media/platform/${FILE}`);
      assert.deepEqual([calls.removed, calls.innerDelete], [[FILE, FILE], []]);
    }
  });

  it("deletes older local files through the inner driver", async () => {
    const { storage, calls } = setup();
    await storage.delete(KEY, `/uploads/${KEY}`);
    await storage.delete(KEY);
    assert.deepEqual([calls.innerDelete, calls.removed], [[KEY, KEY], []]);
  });

  it("refuses a stored key that points at another couple's file", async () => {
    for (const key of ["couples/c2/assets/a.jpg", "couples/c1/../c2/assets/a.jpg", "couples/c10/a.jpg", "a.jpg"]) {
      const { storage, calls } = setup({ writeToDrive: false });
      await storage.delete(key, `https://api.example.com/uploads/${key}`);
      assert.deepEqual([calls.innerDelete, calls.logs.length], [[], 1], key);
    }
  });

  it("refuses to delete a spreadsheet or another couple's photo, whatever the sheet says", async () => {
    for (const info of [{ mimeType: "application/vnd.google-apps.spreadsheet" }, { name: "c2.a.jpg" }, { name: "c10.a.jpg" }, { name: "a.jpg" }]) {
      const { storage, calls } = setup({ info });
      await storage.delete(KEY, `/media/platform/${FILE}`);
      assert.deepEqual([calls.removed, calls.innerDelete, calls.logs.length], [[], [], 1], JSON.stringify(info));
    }
  });

  it("does not throw on a missing file or a failing Drive", async () => {
    const quiet = [{ info: null }, { removeError: { code: 404 } }];
    for (const o of quiet) {
      const { storage, calls } = setup(o);
      await storage.delete(KEY, `/media/platform/${FILE}`);
      assert.equal(calls.logs.length, 0);
    }
    for (const o of [{ statError: new Error("offline") }, { removeError: new Error("offline") }]) {
      const { storage, calls } = setup(o);
      await storage.delete(KEY, `/media/platform/${FILE}`);
      assert.match(calls.logs[0] as string, /offline/);
    }
  });

  it("falls back to a real local file and can delete it again", async (t) => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), "uploads-"));
    t.after(() => fs.rm(dir, { recursive: true, force: true }));
    const storage = createPlatformStorage({
      coupleId: "c1", inner: createLocalStorage(dir, API), writeToDrive: true, publicApiUrl: API, log: () => {},
      drive: { upload: async () => { throw new Error("down"); }, stat: async () => null, remove: async () => {} },
    });
    const url = await storage.put(KEY, BODY, "image/jpeg");
    assert.equal(url, `${API}/uploads/${KEY}`);
    assert.deepEqual(await fs.readFile(path.join(dir, KEY)), BODY);
    await storage.delete(KEY, url);
    await assert.rejects(fs.stat(path.join(dir, KEY)));
  });
});

describe("a couple's own Drive over the platform driver", () => {
  function both(connected: boolean, writeToDrive: boolean, ownError?: Error) {
    const platform = setup({ writeToDrive });
    const removed: string[] = [];
    const storage = createCoupleStorage({
      coupleId: "c1", fallback: platform.storage, publicApiUrl: API, log: () => {},
      isConnected: async () => connected,
      markNeedsReconnect: async () => {},
      drive: {
        async upload() { if (ownError) throw ownError; return "1OwnDriveFile000"; },
        async remove(_c: string, id: string) { removed.push(id); },
      } as unknown as DriveGateway,
    });
    return { storage, platform: platform.calls, removed };
  }

  it("comes first when it is connected", async () => {
    const { storage, platform } = both(true, true);
    assert.equal(await storage.put(KEY, BODY, "image/jpeg"), `${API}/media/c1/1OwnDriveFile000`);
    assert.equal(platform.uploads.length, 0);
  });

  it("uses the platform Drive after a token problem only when that is the default driver", async () => {
    const revoked = new Error("invalid_grant");
    assert.match(await both(true, true, revoked).storage.put(KEY, BODY, "image/jpeg"), /\/media\/platform\//);
    const off = both(true, false, revoked);
    assert.match(await off.storage.put(KEY, BODY, "image/jpeg"), /\/uploads\//);
    assert.equal(off.platform.uploads.length, 0);
  });

  it("deletes each file where it lives", async () => {
    const { storage, platform, removed } = both(true, true);
    await storage.delete(KEY, "/media/c1/1OwnDriveFile000");
    await storage.delete(KEY, `/media/platform/${FILE}`);
    assert.deepEqual([removed, platform.removed], [["1OwnDriveFile000"], [FILE]]);
  });
});

describe("platform drive gateway", () => {
  type Deps = Parameters<typeof createPlatformDriveGateway>[0];
  function gateway(adapter: Partial<Deps["adapter"]>, get?: (p: Record<string, unknown>) => Promise<unknown>) {
    return createPlatformDriveGateway({
      adapter: adapter as Deps["adapter"],
      credentials: { clientId: "id", clientSecret: "secret" },
      refreshToken: () => "refresh",
      uploadTimeoutMs: 20,
      createClient: (() => ({ files: { get } })) as unknown as Deps["createClient"],
    });
  }
  const file = { filename: "c1.a.jpg", mimeType: "image/jpeg", folder: "Mongkolka uploads/c1/assets", body: BODY };

  it("uploads privately with no actor, so lsdb uses the platform account", async () => {
    let seen: Record<string, unknown> = {};
    const g = gateway({ upload: async (_b, o) => { seen = { ...o }; return `https://drive.google.com/uc?id=${FILE}`; } });
    assert.equal(await g.upload(file), FILE);
    assert.equal(seen.public, false);
    assert.equal(seen.folder, file.folder);
    assert.ok(!("actorContext" in seen));
  });

  it("rejects an upload that hangs or returns no id", async () => {
    await assert.rejects(gateway({ upload: () => new Promise(() => {}) }).upload(file), /took longer/);
    await assert.rejects(gateway({ upload: async () => "https://nowhere.test/" }).upload(file), /no file id/);
  });

  it("reads file details, and reports missing and trashed files as null", async () => {
    const info = { name: "c1.a.jpg", mimeType: "image/png", size: "5", md5Checksum: "m" };
    assert.deepEqual(await gateway({}, async () => ({ data: info })).stat(FILE), { name: "c1.a.jpg", mimeType: "image/png", size: 5, etag: "m" });
    assert.equal(await gateway({}, async () => ({ data: { ...info, trashed: true } })).stat(FILE), null);
    assert.equal(await gateway({}, async () => { throw Object.assign(new Error("no"), { code: 404 }); }).stat(FILE), null);
    await assert.rejects(gateway({}, async () => { throw new Error("offline"); }).stat(FILE), /offline/);
  });
});
