import { test } from "node:test";
import assert from "node:assert/strict";
import createHistoryStore from "../history-store.js";
import Tempo from "../core.js";

function fixture(locks) {
  const data = new Map(), notices = [];
  const api = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
  const store = createHistoryStore({
    storage: () => api, locks: () => locks, normalizeRecord: Tempo.record, parseBests: Tempo.bests,
    notify: (key) => notices.push(key),
  });
  return { store, data, api, notices };
}

test("store keeps the last valid read on storage loss and resets on restore", () => {
  const { store, data, notices } = fixture();
  data.set(store.historyKey, JSON.stringify([{ lang: "ar", wpm: 56, accuracy: 99.7 }]));
  const rows = store.readHistory();
  assert.equal(rows[0].accuracy, 99.7);
  data.set(store.historyKey, "{");
  assert.deepEqual(store.readHistory(), rows);
  store.saveHistory([]);
  assert.deepEqual(notices, ["sessionOnly"]);
  assert.equal(data.get(store.historyKey), "{");
  data.set(store.historyKey, "[]");
  store.restored([]);
  assert.equal(store.memoryOnly, false);
  assert.deepEqual(store.readHistory(), []);
});

test("queue reports callback failure once, does not replay and continues in order", async () => {
  const { store, notices } = fixture({ request: async (_, fn) => fn() });
  const seen = [];
  store.locked(() => { seen.push(1); throw Error("synthetic"); });
  store.locked(() => seen.push(2));
  await store.idle();
  assert.deepEqual(seen, [1, 2]);
  assert.deepEqual(notices, ["storageFailed"]);
});

test("a stale in-tab best cannot overwrite a newer best written by another tab", () => {
  const { store, data } = fixture();
  const row = { lang: "ar", format: "timed", duration: 30, wpm: 45 };
  store.rememberBest(row);
  data.set(store.bestKey, JSON.stringify({ "ar|timed|30": 78 }));
  store.rememberBest({ ...row, lang: "en" });
  assert.deepEqual(JSON.parse(data.get(store.bestKey)), { "ar|timed|30": 78, "en|timed|30": 45 });
});

test("best write failure remains visible and does not block history", () => {
  const { store, api, notices, data } = fixture();
  const save = api.setItem;
  api.setItem = (k, v) => {
    if (k === store.bestKey) throw Error("quota");
    save(k, v);
  };
  store.rememberBest({ lang: "ar", format: "timed", duration: 30, wpm: 45 });
  assert.equal(store.storedBests()["ar|timed|30"], 45);
  store.saveHistory([]);
  assert.equal(data.get(store.historyKey), "[]");
  assert.deepEqual(notices, ["storageFailed"]);
});
