const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");

/** Charge le module avec une API et un XMLHttpRequest simulés. */
function load({ api = async () => ({}), storageStatus = 200, networkError = false } = {}) {
  const calls = [];
  const puts = [];
  class FakeXhr {
    upload = {};
    headers = {};
    open(method, url) { this.method = method; this.url = url; }
    setRequestHeader(name, value) { this.headers[name] = value; }
    abort() { this.aborted = true; this.onabort(); this.onloadend(); }
    send(file) {
      puts.push({ method: this.method, url: this.url, headers: this.headers, file });
      setImmediate(() => {
        if (this.aborted) return;
        this.upload.onprogress({ lengthComputable: true, loaded: 1, total: 4 });
        this.upload.onprogress({ lengthComputable: true, loaded: 4, total: 4 });
        this.status = storageStatus;
        if (networkError) this.onerror(); else this.onload();
        this.onloadend();
      });
    }
  }
  const source = ts.transpileModule(fs.readFileSync("src/lib/adminEpisodeMedia.ts", "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const exports = {};
  const adminApi = async (url, options) => { calls.push({ url, body: options?.body && JSON.parse(options.body) }); return api(url); };
  new Function("require", "exports", "XMLHttpRequest", source)(() => ({ adminApi }), exports, FakeXhr);
  return { ...exports, calls, puts };
}

const uploadApi = async () => ({ data: { uploadId: "u1", uploadUrl: "https://stockage.test/u1" } });
const mp3 = { name: "Episode.MP3", size: 1000, type: "audio/mp3" };

test("le fichier est envoyé au stockage, avec sa progression, puis confirmé", async () => {
  const m = load({ api: uploadApi });
  const progress = [];
  assert.equal(await m.uploadEpisodeFile("ep1", "AUDIO", mp3, p => progress.push(p)), "u1");
  assert.deepEqual(progress, [25, 100]);
  assert.equal(m.puts.length, 1);
  assert.equal(m.puts[0].file, mp3);
  assert.equal(m.puts[0].headers["Content-Type"], "audio/mpeg");
  assert.deepEqual(m.calls.map(c => c.url), ["/admin/episodes/ep1/audio/uploads", "/admin/episodes/ep1/audio/uploads/u1/complete"]);
  assert.deepEqual(m.calls[0].body, { filename: "Episode.MP3", mimeType: "audio/mpeg", sizeBytes: 1000, mediaType: "AUDIO" });
});

test("un envoi refusé, coupé ou annulé échoue sans être confirmé", async () => {
  for (const [options, message] of [[{ storageStatus: 403 }, /HTTP 403/], [{ networkError: true }, /réseau/]]) {
    const m = load({ api: uploadApi, ...options });
    await assert.rejects(m.uploadEpisodeFile("ep1", "AUDIO", mp3, () => {}), message);
    assert.equal(m.calls.length, 1);
  }
  const m = load({ api: uploadApi });
  const controller = new AbortController();
  const upload = m.uploadEpisodeFile("ep1", "AUDIO", mp3, () => controller.abort(), controller.signal);
  await assert.rejects(upload, /annulé/);
  assert.equal(m.calls.length, 1);
});

test("les fichiers vides, trop lourds ou d'un autre format sont refusés", () => {
  const { validateMediaFile } = load();
  assert.equal(validateMediaFile("AUDIO", mp3), null);
  assert.equal(validateMediaFile("VIDEO", { name: "a.mov", size: 1 }), null);
  assert.match(validateMediaFile("VIDEO", mp3), /Format/);
  assert.match(validateMediaFile("AUDIO", { name: "a.mp3", size: 0 }), /vide/);
  assert.match(validateMediaFile("AUDIO", { name: "a.mp3", size: 251 * 1024 * 1024 }), /250 Mo/);
});

test("l'attente s'arrête quand le média est rattaché, en échec ou trop long", async () => {
  const wait = (status, mediaSources, extra) => {
    const m = load({ api: async url => ({ data: url.startsWith("/creator") ? { mediaAsset: { id: "a1", status } } : { mediaSources } }) });
    return m.waitForEpisodeMedia("ep1", "u1", { attempts: 2, intervalMs: 1, ...extra });
  };
  assert.equal(await wait("READY", [{ mediaAssetId: "a1" }]), true);
  assert.equal(await wait("READY", []), false);
  assert.equal(await wait("PROCESSING", []), false);
  await assert.rejects(wait("FAILED", []), /illisible/);
});
