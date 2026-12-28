import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";

function setup(t) {
  const { window: w } = new JSDOM(readFileSync("index.html", "utf8"), {
    url: "http://localhost/", runScripts: "outside-only",
  });
  t.after(() => w.close());
  const $ = (id) => w.document.getElementById(id);
  const board = $("leaders");
  board.showModal = () => { board.open = true; };
  const element = (tag, cls = "", text = "") => {
    const el = w.document.createElement(tag);
    el.className = cls;
    el.textContent = text;
    return el;
  };
  const calls = [];
  const me = { mine: true, tag: 7, rank: 7, wpm: 45, accuracy: 95 };
  const top = Array.from({ length: 20 }, (_, i) => ({ ...me, tag: i + 1, rank: i + 1, mine: i === 6 }));
  let lang = "en";
  let failure;
  let timeout;
  w.AbortSignal.timeout = (ms) => { timeout = ms; return new w.AbortController().signal; };
  w.fetch = async (_, options) => {
    const body = JSON.parse(options.body);
    calls.push({ body, credentials: options.credentials, referrer: options.referrerPolicy, timeout });
    if (failure) throw new Error(failure);
    return { ok: true, json: async () => body.op === "start" ? true : top };
  };
  w.performance.now = () => 100;
  w.eval(readFileSync("leaders.js", "utf8"));
  const api = w.keytempoLeaders({
    $, board, element, getLanguage: () => lang, isCurrent: () => true,
    digits: String, percent: (n) => n + "%", tr: (k) => k,
  });
  return { w, api, calls, $, fail: (f) => { failure = f; }, arabic: () => { lang = "ar"; } };
}

test("an immediate retry after an offline or timed out start gets a new request", async (t) => {
  for (const reason of ["offline", "TimeoutError"]) {
    const { api, calls, fail } = setup(t);
    const run = { ticket: "synthetic" };
    fail(reason);
    assert.equal(await api.beginRank(run), false);
    fail(null);
    assert.equal(await api.beginRank(run), true);
    assert.equal(await api.beginRank(run), true);
    assert.equal(calls.length, 2);
  }
});

test("local board renders 20 rows and personal rank, retries, separates languages and sends only totals", async (t) => {
  const { api, calls, $, fail, arabic } = setup(t);
  fail("offline");
  await api.openLeaders();
  assert.match($("rank-note").textContent, /Refresh/);
  fail(null);
  await api.openLeaders();
  assert.equal($("rank-list").querySelectorAll("tbody tr").length, 20);
  assert.match($("rank-note").textContent, /Your best · #7/);
  const run = { ticket: "synthetic", retained: 19, correct: 19, incorrect: 1, batch: 20, raw: "private" };
  await api.beginRank(run);
  arabic();
  run.accepted = api.beginRank(run);
  const pane = $("results");
  await api.submitRank({ ...run, correct: 18 }, pane);
  await api.submitRank({ ...run, pasted: true }, pane);
  await api.submitRank(run, pane);
  assert.match(pane.querySelector(".rank-status").textContent, /مركزك/);
  assert.deepEqual(calls.map(c => c.body.op), ["board", "board", "start", "start", "finish"]);
  assert.deepEqual(calls.map(c => c.body.locale), ["en", "en", "en", "ar", "ar"]);
  for (const { body, credentials, referrer, timeout } of calls) {
    assert.equal(credentials, "omit");
    assert.equal(referrer, "no-referrer");
    assert.equal(timeout, 10000);
    const totals = body.op === "finish" ? ["kept", "hits", "misses"] : [];
    assert.deepEqual(Object.keys(body).sort(), ["op", "locale", "ticket", ...totals].sort());
  }
});


test("a delayed timeout cannot invalidate a newer ranked window", async (t) => {
  const { w, api } = setup(t);
  const timers = [];
  let now = 0;
  let requests = 0;
  w.performance.now = () => now;
  w.AbortSignal.timeout = (delay) => {
    const controller = new w.AbortController();
    timers.push({ deadline: now + delay, controller });
    return controller.signal;
  };
  w.fetch = async (_, { signal }) => {
    requests++;
    if (requests === 1)
      await new Promise((_, reject) => {
        signal.addEventListener("abort", () => reject(signal.reason), { once: true });
      });
    return { ok: true, json: async () => true };
  };
  const run = { ticket: "synthetic" };
  const old = api.beginRank(run);
  now = 3999;
  assert.equal(api.beginRank(run), old);
  now = 4000;
  const next = api.beginRank(run);
  assert.notEqual(next, old);
  assert.equal(await next, true);
  assert.equal(timers[0].deadline, 10000);
  now = 10000;
  const latest = api.beginRank(run);
  assert.equal(await latest, true);
  timers[0].controller.abort(new w.DOMException("Timeout", "TimeoutError"));
  assert.equal(await old, false);
  assert.equal(api.beginRank(run), latest);
  assert.equal(requests, 3);
});
