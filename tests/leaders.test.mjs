import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";

function setup(t, localOnly = false) {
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
  if (localOnly) w.document.documentElement.setAttribute("data-local-preview", "");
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
  const run = { ticket: api.rankTicket(true), duration: 60, retained: 19, correct: 19, incorrect: 1, batch: 20, raw: "private" };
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

test("one submission per ranked run even when the connection fails", async (t) => {
  const { api, calls, $, fail } = setup(t);
  const run = { ticket: api.rankTicket(true), duration: 60, retained: 50, correct: 50, incorrect: 1, batch: 52 };
  run.accepted = api.beginRank(run);
  await run.accepted;
  fail("offline");
  await Promise.all([api.submitRank(run, $("results")), api.submitRank(run, $("results"))]);
  assert.equal(calls.filter(({ body }) => body.op === "finish").length, 1);
  assert.match($("results").textContent, /not confirmed/);
});

test("invalid totals, elapsed time and changed identity cannot submit", async (t) => {
  const { api, calls, $ } = setup(t);
  for (const change of [{ retained: 55 }, { incorrect: -1 }, { correct: NaN }, { batch: 5.5 },
    { retained: "20" }, { duration: 30 }, { ticket: "different" }]) {
    const run = { ticket: api.rankTicket(true), duration: 60, retained: 50, correct: 50, incorrect: 1, batch: 51 };
    run.accepted = api.beginRank(run);
    Object.assign(run, change);
    await api.submitRank(run, $("results"));
  }
  assert.equal(calls.filter(({ body }) => body.op === "finish").length, 0);
});

test("empty and malformed boards, retry and expired start", async (t) => {
  const { api, w, $, calls } = setup(t);
  await api.openLeaders([]);
  assert.match($("rank-note").textContent, /No scores/);
  await api.openLeaders([{ mine: true, tag: 1, rank: 1, accuracy: 120, wpm: -1 }]);
  assert.match($("rank-note").textContent, /Refresh/);
  await api.openLeaders();
  assert.equal($("rank-list").querySelectorAll("tbody tr").length, 20);
  w.fetch = async () => ({ ok: false, status: 401 });
  const run = { ticket: api.rankTicket(true), duration: 60, retained: 50, correct: 50, incorrect: 1, batch: 51 };
  run.accepted = api.beginRank(run);
  await api.submitRank(run, $("results"));
  assert.match($("results").textContent, /not confirmed/);
  assert.equal(calls.length, 1);
});

// Reference service for the proposed server contract. No network or real scores.
test("isolated ranking contract uses server time, checks totals and deduplicates a retry", () => {
  const attempts = new Map();
  const scores = new Map();
  const finish = (id, now, body) => {
    const attempt = attempts.get(id);
    if (!attempt || body.ticket !== attempt.ticket || body.locale !== attempt.locale) return null;
    const { kept, hits, misses } = body;
    if (![kept, hits, misses].every((n) => Number.isSafeInteger(n) && n >= 0) ||
        kept < 5 || kept > hits || misses > hits / 19) return null;
    const signature = [kept, hits, misses].join("/");
    if (scores.has(id)) return scores.get(id).signature === signature ? scores.get(id) : null;
    if (now < attempt.start + 60000 || now > attempt.expires) return null;
    const result = { signature, wpm: Math.round(kept / 5), accuracy: hits * 100 / (hits + misses) };
    scores.set(id, result);
    return result;
  };
  const body = { ticket: "local", locale: "ar", kept: 1500, hits: 1501, misses: 1 };
  attempts.set(1, { ticket: body.ticket, locale: body.locale, start: 0, expires: 90000 });
  assert.equal(finish(1, 59000, body), null);
  assert.equal(finish(1, 91000, body), null);
  for (const bad of [{ locale: "en" }, { ticket: "other" }, { kept: 1502 }, { misses: 100 }, { hits: 1.5 }])
    assert.equal(finish(1, 61000, { ...body, ...bad }), null);
  const result = finish(1, 61000, body);
  assert.equal(result.wpm, 300);
  assert.equal(result.accuracy, 150100 / 1502);
  assert.equal(finish(1, 62000, body), result);
  assert.equal(finish(1, 63000, { ...body, kept: 1501 }), null);
  assert.equal(scores.size, 1);
});

test("the client accepts fast consistent counts and rejects a replaced browser ID", async (t) => {
  const { api, calls, $, w } = setup(t);
  const run = { ticket: api.rankTicket(true), duration: 60, retained: 1500, correct: 1500, incorrect: 0, batch: 1500 };
  run.accepted = api.beginRank(run);
  await api.submitRank(run, $("results"));
  const next = { ...run };
  next.accepted = api.beginRank(next);
  w.localStorage.removeItem("keytempo.rank.v1");
  await api.submitRank(next, $("results"));
  assert.deepEqual(calls.map(({ body }) => body.op), ["start", "finish", "start"]);
});

test("board limits rendering to the advertised top 20 and retains the participant outside it", async (t) => {
  const { api, $ } = setup(t);
  const rows = Array.from({length: 100}, (_, i) => ({
    rank: i + 1, tag: i + 1, mine: i === 72, wpm: 200 - i, accuracy: 98,
  }));
  await api.openLeaders(rows);
  const body = $("rank-list").querySelector("tbody");
  assert.equal(body.rows.length, 21);
  assert.equal(body.rows[20].cells[0].textContent, "73");
  assert.match($("rank-note").textContent, /#73/);
  await api.openLeaders(rows.map((row) => ({...row, mine: false})));
  assert.equal($("rank-list").querySelectorAll("tbody tr").length, 20);
});

test("isolated preview explains the disabled board without a request or identity", async (t) => {
  const { $, api, w, calls, arabic } = setup(t, true);
  await api.openLeaders();
  assert.match($("rank-note").textContent, /off in this preview/);
  arabic();
  await api.openLeaders();
  assert.match($("rank-note").textContent, /معطّلة/);
  for (const id of ["rank-refresh", "rank-go"]) {
    assert.equal($(id).hidden, true);
    $(id).click();
  }
  assert.equal(w.localStorage.getItem("keytempo.rank.v1"), null);
  assert.deepEqual(calls, []);
});
