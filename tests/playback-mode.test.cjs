const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");

function player(storage = new Map()) {
  const localStorage = { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) };
  const source = ts.transpileModule(fs.readFileSync("src/store/playerStore.ts", "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const exports = {};
  new Function("require", "exports", "localStorage", source)(name =>
    name === "./visitorPreferencesStore" ? { useVisitorPreferencesStore: { getState: () => ({ remember() {} }) } } : require(name),
    exports, localStorage);
  return exports.usePlayerStore.getState;
}
const episode = { id: "test", durationSeconds: 120, mediaSources: [{ type: "AUDIO" }, { type: "VIDEO" }] };

test("la bascule conserve la position et la pause, y compris après rechargement de la préférence", () => {
  const storage = new Map();
  const state = player(storage);
  state().playEpisode(episode, "AUDIO", 32.5);
  state().pause();
  state().setMode("VIDEO");
  assert.equal(state().startAt, 32.5);
  assert.equal(state().seekRequest.time, 32.5);
  assert.equal(state().isPlaying, false);
  const next = player(storage);
  next().playEpisode(episode);
  assert.equal(next().activeSource.type, "VIDEO");
  next().playEpisode({ ...episode, mediaSources: [{ type: "AUDIO" }] });
  assert.equal(next().mode, "AUDIO");
  next().setMode("VIDEO");
  assert.equal(next().mode, "AUDIO");
  next().playEpisode(episode);
  assert.equal(next().mode, "VIDEO");
});

test("la lecture fonctionne si le stockage est bloqué", () => {
  const denied = () => { throw new Error("denied"); };
  const state = player({ get: denied, set: denied });
  state().playEpisode(episode);
  state().setMode("VIDEO");
  assert.equal(state().isPlaying, true);
  assert.equal(state().mode, "VIDEO");
});
