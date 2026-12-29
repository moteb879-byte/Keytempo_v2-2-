import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";
import Tempo from "../core.js";
const read = (file) => readFileSync(file, "utf8");
const json = (file) => JSON.parse(read(file));
const wait = () => new Promise((r) => setTimeout(r, 10));
const training = "keytempo.training.v3",
  history = "keytempo.history.v3";
function setup(t, prefs = {}, search = "", fail = false, built = false) {
  const { window: w } = new JSDOM(read(built ? "dist/index.html" : "index.html"), {
    url: "http://localhost/" + search,
    runScripts: "outside-only",
    pretendToBeVisual: true,
  });
  t.after(() => w.close());
  const el = (id) => w.document.getElementById(id);
  const select = (id, value) => {
    el(id).value = value;
    el(id).dispatchEvent(new w.Event("change"));
  };
  const input = (value, id = "capture") => {
    el(id).value = value;
    el(id).dispatchEvent(new w.Event("input"));
  };
  const click = (id) => el(id).click();
  const submit = () => el("training-form").requestSubmit();
  const rows = () => JSON.parse(w.localStorage.getItem(history));
  const requests = [];
  w.fetch = async (url) => {
    requests.push(url);
    return { ok: !fail, json: async () => json((built ? "dist/" : "") + url) };
  };
  let startCount = 0;
  w.AudioContext = class AudioContext {
    constructor() {
      this.state = "running";
      this.sampleRate = 8000;
    }
    createGain() {
      return { connect() {}, gain: {} };
    }
    createBuffer(n, count) {
      return { getChannelData: () => new Float32Array(count) };
    }
    createBufferSource() {
      return {
        connect() {},
        start() {
          startCount++;
        },
        stop() {},
      };
    }
  };
  w.matchMedia = () => ({ matches: true });
  w.Range.prototype.getClientRects = () => [];
  w.HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  w.HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  let now = 0;
  w.performance.now = () => now;
  w.localStorage.setItem(training, JSON.stringify(prefs));
  const firstWord = el("word-track").firstElementChild;
  w.eval(read("core.js") + "\n" + read("settings.js") + "\n" + read("script.js"));
  return {
    w,
    firstWord,
    el,
    click,
    input,
    select,
    submit,
    rows,
    requests,
    starts: () => startCount,
    time: (n) => (now = n),
    phase: () => w.document.body.dataset.phase,
  };
}
test("all passages: IDs, difficulty, word counts, script, spacing, duplicate text and titles", () => {
  const ids = new Set(),
    texts = new Set();
  for (const lang of ["en", "ar"]) {
    const rows = json("library/" + lang + ".json");
    const titles = new Set();
    assert.ok(rows.length >= 300);
    for (const p of rows) {
      assert.equal(p.language, lang);
      assert.ok(p.id.startsWith(lang + "-") && !ids.has(p.id));
      ids.add(p.id);
      assert.ok(p.title.trim() && !titles.has(p.title.toLowerCase()), p.title);
      titles.add(p.title.toLowerCase());
      const plain = p.text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
      assert.ok(!texts.has(plain), p.title);
      texts.add(plain);
      assert.ok(Tempo.categories.includes(p.category));
      assert.equal(p.text, p.text.trim().normalize("NFC").replace(/\s+/gu, " "));
      assert.equal(p.wordCount, p.text.split(" ").length);
      assert.ok(p.wordCount >= 7 && /[.!?؟"]$/u.test(p.text), p.title);
      assert.equal(
        p.difficulty,
        p.wordCount <= 13
          ? "beginner"
          : p.wordCount <= 24
            ? "intermediate"
            : p.wordCount < 45
              ? "advanced"
              : "expert",
      );
      assert.doesNotMatch(p.text + p.title, lang === "ar" ? /[a-z]/i : /\p{Script=Arabic}/u);
    }
    for (const category of Tempo.categories) {
      const group = rows.filter((r) => r.category === category);
      assert.ok(group.length >= 30);
      for (const level of Tempo.levels)
        assert.ok(
          group.some((r) => r.difficulty === level),
          category + level,
        );
    }
  }
});
test("scoring units, correction and elapsed time", () => {
  assert.equal(Tempo.speed(125, 30), 50);
  assert.equal(Tempo.speed(9, 0), 0);
  assert.equal(Tempo.accuracy(4, 1), 80);
  assert.equal(Tempo.accuracy(0, 0), 0);
});
test("English default, Arabic switch, preview, filtering and exact selection", async (t) => {
  const { el, w, click, requests, input, submit } = setup(t, { enPassage: "bus" });
  await wait();
  assert.match(el("word-track").textContent, /^On Thursday/);
  assert.deepEqual(requests, ["library/en.json"]);
  w.document.querySelector("[data-lang=ar]").click();
  await wait();
  assert.equal(w.document.documentElement.dir, "rtl");
  assert.equal(el("capture").lang, "ar");
  click("library");
  input("missing999", "filter-query");
  assert.equal(el("passage-choice").checkValidity(), false);
  input("", "filter-query");
  input("science", "filter-category");
  input("beginner", "filter-level");
  const preview = el("passage-preview").textContent;
  assert.ok(preview);
  submit();
  assert.equal(el("word-track").textContent, preview);
  const seen = new Set();
  for (let i = 0; i < 10; i++) {
    seen.add(el("word-track").textContent);
    click("next-text");
  }
  assert.equal(seen.size, 10);
  w.document.querySelector("[data-lang=en]").click();
  await wait();
  assert.equal(w.document.documentElement.dir, "ltr");
  assert.deepEqual(requests, ["library/en.json", "library/ar.json"]);
});
test("timer starts on first key, strict deadline, correct WPM and history", async (t) => {
  const { input, time, el, rows, phase } = setup(t, { format: "timed", durationChoice: "15" });
  await wait();
  time(20000);
  assert.equal(phase(), "ready");
  const text = el("word-track").textContent.slice(0, 25);
  input(text);
  time(34999);
  input(text + "x");
  assert.equal(phase(), "running");
  time(35000);
  input(text + "xy");
  await wait();
  assert.equal(phase(), "done");
  assert.equal(rows()[0].duration, 15);
  assert.equal(rows()[0].wpm, 20 + (text.length === 25 && el("word-track").textContent[25] === "x" ? 1 : 0));
  assert.equal(Number(el("result-correct").textContent) + Number(el("result-incorrect").textContent), 26);
});
test("custom text stays local and inert, errors remain after correction, goals and drill", async (t) => {
  const { w, el, input, click, select, submit, rows, time, requests } = setup(t);
  await wait();
  click("open-training");
  select("opt-format", "custom");
  const box = w.document.querySelector("#training-form textarea");
  box.value = "<b>秘密</b> test";
  box.dispatchEvent(new w.Event("input"));
  select("opt-goalAccuracy", "80");
  submit();
  assert.equal(el("word-track").querySelector("b"), null);
  input("x");
  input("");
  time(12000);
  input(box.value);
  await wait();
  assert.equal(rows()[0].wpm, box.value.length);
  assert.equal(rows()[0].accuracy, Math.round((100 * box.value.length) / (box.value.length + 1)));
  assert.deepEqual(rows()[0].misses, {});
  assert.ok(!JSON.stringify(w.localStorage).includes("秘密"));
  assert.match(el("diagnostics").textContent, /Goal reached/);
  assert.match(el("miss-ranking").textContent, /1 miss/);
  w.document.querySelector("[data-i18n=weakDrill]").click();
  assert.equal(el("mode-name").textContent, "Targeted practice");
  assert.deepEqual(requests, ["library/en.json"]);
});
test("Arabic relaxed hamza, RTL, scoring and typed output isolation", async (t) => {
  const { el, input, time, rows, phase } = setup(t, { strict: false }, "?lang=ar");
  await wait();
  const expected = el("word-track").textContent;
  assert.ok(expected.includes("أ"));
  input(expected[0]);
  time(60000);
  input(expected.replaceAll("أ", "ا"));
  await wait();
  assert.equal(phase(), "done");
  assert.equal(rows()[0].accuracy, 100);
  assert.equal(rows()[0].lang, "ar");
  assert.equal(rows()[0].wpm, Math.round(expected.length / 5));
});
test("random words, hand, row, daily challenge and appearance controls", async (t) => {
  const { el, input, click, select, submit, w } = setup(t, { format: "count", enSource: "words" });
  await wait();
  assert.match(el("word-track").textContent, /^[a-z ]+$/);
  assert.equal(el("word-track").textContent.split(" ").length, 25);
  for (const format of ["hand", "row"]) {
    click("open-training");
    select("opt-format", format);
    submit();
    assert.equal(el("word-track").children.length, 25);
  }
  select("theme-select", "paper");
  assert.equal(w.document.documentElement.dataset.theme, "paper");
  click("daily");
  const text = el("word-track").textContent;
  click("restart");
  assert.equal(el("word-track").textContent, text);
  input(text[0]);
  assert.ok(w.document.body.classList.contains("zen-writing"));
  click("zen-control");
  assert.ok(!w.document.body.classList.contains("zen-writing"));
});
test("library failure offers retry", async (t) => {
  const { el, w, click, phase } = setup(t, {}, "", true);
  await wait();
  assert.ok(!el("retry").hidden);
  w.fetch = async (url) => ({ ok: true, json: async () => json(url) });
  click("retry");
  await wait();
  assert.equal(phase(), "ready");
});
test("backup strips unknown fields and rejects invalid input, restores after quota error", () => {
  const input = {
    version: 1,
    settings: { theme: "slate" },
    training: { goalAccuracy: 93 },
    language: "en",
    history: [
      {
        wpm: 35,
        duration: 60,
        accuracy: 93,
        lang: "en",
        format: "custom",
        text: "private",
        misses: { a: 2 },
      },
    ],
    bests: { "en|timed|30": 35 },
  };
  const parse = () => Tempo.backup(input, { theme: "paper" }, { goalAccuracy: 0 });
  const data = parse();
  assert.deepEqual(data.history[0].misses, {});
  assert.equal(data.history[0].text, undefined);
  input.training.goalAccuracy = 1000;
  assert.throws(parse);
  input.training.goalAccuracy = 93;
  input.history[0].wpm = -1;
  assert.throws(parse);
  const store = new Map([["first", "safe"]]);
  const storage = {
    getItem: (k) => store.get(k),
    setItem: (k, v) => {
      if (k === "last") throw Error("quota");
      store.set(k, v);
    },
  };
  assert.throws(() =>
    Tempo.restore(storage, [
      ["first", 2],
      ["last", 1],
    ]),
  );
  assert.equal(store.get("first"), "safe");
});

function custom(app, text) {
  const { click, select, w, submit } = app;
  click("open-training");
  select("opt-format", "custom");
  const box = w.document.querySelector("#training-form textarea");
  box.value = text;
  box.dispatchEvent(new w.Event("input"));
  submit();
}
test("final word early space, one-event result and strict hamza stop", async (t) => {
  const app = setup(t);
  await wait();
  custom(app, "abc");
  app.input("a");
  app.input("a ");
  app.time(5000);
  app.input("abc");
  await wait();
  assert.equal(app.rows()[0].accuracy, 75);
  custom(app, "a");
  app.input("a");
  await wait();
  assert.equal(app.rows().at(-1).clean, false);
  assert.equal(app.el("result-wpm").textContent, "—");
  const arabic = setup(t, { stop: true }, "?lang=ar");
  await wait();
  custom(arabic, "أب");
  arabic.input("ا");
  arabic.input("اب");
  assert.equal(arabic.el("capture").value, "");
  arabic.time(2000);
  arabic.input("أب");
  await wait();
  assert.equal(arabic.rows()[0].accuracy, 67);
});
test("real export object, legacy title, failed import during custom round and cross-language restore", async (t) => {
  const app = setup(t);
  const { w, el, click, input, time, rows } = app;
  w.confirm = () => true;
  w.HTMLAnchorElement.prototype.click = () => {};
  let data;
  w.Blob = class Backup {
    constructor([body]) {
      data = JSON.parse(body);
    }
  };
  w.URL.createObjectURL = () => "blob:synthetic";
  w.localStorage.setItem(
    history,
    JSON.stringify([
      { lang: "ar", format: "readyTexts", wpm: 45, accuracy: 99, duration: 30, passageTitle: "خبز الصباح" },
    ]),
  );
  await wait();
  custom(app, "abc");
  input("x");
  click("open-history");
  w.document.querySelector("[data-i18n=exportData]").click();
  await wait();
  assert.equal(data.history[0].passageTitle, "خبز الصباح");
  data.language = "ar";
  data.training.format = "timed";
  data.settings.theme = "terminal";
  const file = el("history-content").querySelector("input[type=file]");
  Object.defineProperty(file, "files", { value: [{ size: 500, text: async () => JSON.stringify(data) }] });
  w.fetch = async () => ({ ok: false });
  await file.onchange();
  assert.equal(w.document.documentElement.lang, "en");
  assert.equal(el("notice").textContent, "");
  assert.ok(el("history-dialog").open);
  el("history-dialog").close();
  time(3000);
  input("xbc");
  await wait();
  assert.equal(rows().at(-1).format, "custom");
  assert.deepEqual(rows().at(-1).misses, {});
  assert.equal(rows()[0].passageTitle, "خبز الصباح");
  w.fetch = async (url) => ({ ok: true, json: async () => json(url) });
  click("open-history");
  const retry = el("history-content").querySelector("input[type=file]");
  Object.defineProperty(retry, "files", { value: file.files });
  await retry.onchange();
  await wait();
  assert.equal(w.document.documentElement.lang, "ar");
  assert.equal(w.document.documentElement.dataset.theme, "terminal");
  assert.equal(rows().length, 1);
  assert.equal(rows()[0].wpm, 45);
  assert.equal(el("notice").textContent, "تم استيراد النسخة");
});
test("blocked storage, native composition and pasted prompts", async (t) => {
  const app = setup(t);
  await wait();
  const { w, el, input, click, time } = app;
  Object.defineProperty(w, "localStorage", {
    get() {
      throw Error("denied");
    },
  });
  click("open-history");
  assert.match(el("history-content").textContent, /Storage unavailable/);
  el("history-dialog").close();
  custom(app, "abc");
  const paste = new w.Event("paste", { cancelable: true });
  el("capture").dispatchEvent(paste);
  assert.equal(paste.defaultPrevented, false);
  const pasted = "synthetic private text";
  el("capture").value = pasted;
  el("capture").dispatchEvent(new w.InputEvent("input", { inputType: "insertFromPaste", data: pasted }));
  assert.equal(el("capture").value, "");
  assert.equal(app.phase(), "ready");
  assert.equal(el("training-dialog").open, true);
  assert.equal(el("training-form").querySelector("textarea").value, pasted);
  el("training-dialog").close();
  el("capture").dispatchEvent(new w.Event("compositionstart"));
  input("x");
  input("ab");
  assert.equal(app.phase(), "ready");
  el("capture").dispatchEvent(new w.Event("compositionend"));
  time(6000);
  input("abc");
  await wait();
  assert.equal(el("result-accuracy").textContent, "100%");
  click("open-history");
  assert.equal(el("history-content").querySelectorAll(".history-list li").length, 1);
});
test("level advancement, clean best, batch vs incremental scoring and corrections", async (t) => {
  const app = setup(t, {}, "?mode=readyTexts&id=en-daily-v3-1");
  await wait();
  const text = app.el("word-track").textContent;
  for (let i = 0; i < text.length; i++) {
    app.time(i * 200);
    app.input(text.slice(0, i + 1));
  }
  await wait();
  assert.equal(app.rows()[0].accuracy, 100);
  assert.equal(app.rows()[0].wpm, Math.round((text.length * 60) / (text.length - 1)));
  assert.match(app.el("diagnostics").textContent, /New clean personal best/);
  app.w.document.querySelector("[data-i18n=levelUp]").click();
  const selected = json("library/en.json").find((p) => p.text === app.el("word-track").textContent);
  assert.equal(selected.difficulty, "intermediate");
  assert.equal(selected.category, "daily");
  custom(app, "red pen");
  app.input("red p");
  app.input("red ");
  app.input("red");
  app.input("red x");
  app.input("red pe");
  app.time(30000);
  app.input("red pen");
  await wait();
  assert.equal(app.rows().at(-1).accuracy, 90);
});

test("deleting hits, misses, boundaries and Arabic digits preserves net speed and historical accuracy", async (t) => {
  for (const [lang, text] of [["en", "red pen"], ["ar", "ورد ٣٤٥"]]) {
    const app = setup(t, {}, "?lang=" + lang);
    await wait();
    custom(app, text);
    const prefix = text.slice(0, 3);
    app.input(prefix);
    app.input(prefix + " ");
    app.input(prefix);
    app.input(prefix + " ");
    app.input(text.slice(0, 5));
    app.input(prefix + " ");
    app.input(prefix + " x");
    app.input(prefix + " ");
    app.time(12000);
    app.input(text);
    await wait();
    assert.equal(app.rows()[0].wpm, text.length);
    assert.equal(app.rows()[0].accuracy, 90);
  }
});

test("keyboard sound synthesis, persistence and muted operation with a synthetic audio sink", async (t) => {
  const { w, click, input, el, starts } = setup(t);
  await wait();
  click("sound-control");
  assert.equal(el("sound-control").getAttribute("aria-pressed"), "true");
  input("T");
  assert.equal(starts(), 1);
  assert.equal(JSON.parse(w.localStorage.getItem("keytempo.settings.v2")).sound, true);
  click("sound-control");
  input("Th");
  assert.equal(starts(), 1);
});
test("numeric goals, malformed settings and rejected backup size", async (t) => {
  const { w, click, el } = setup(t, {
    format: "custom",
    durationChoice: "-5",
    goalAccuracy: 500,
    ghost: "invalid",
  });
  await wait();
  assert.equal(el("mode-name").textContent, "The last loaf");
  click("open-training");
  assert.equal(el("opt-goalAccuracy").value, "0");
  el("training-dialog").close();
  click("open-history");
  const file = w.document.querySelector("#history-content input[type=file]");
  Object.defineProperty(file, "files", { value: [{ size: 1048577 }] });
  await file.onchange();
  assert.match(el("history-content").textContent, /Invalid or oversized/);
});
test("status labels, focusable buttons, three themes, and all training choices render in both languages", async (t) => {
  for (const lang of ["en", "ar"]) {
    const { w, el, click, select, submit } = setup(t, {}, "?lang=" + lang);
    await wait();
    for (const theme of ["terminal", "paper", "slate"]) {
      select("theme-select", theme);
      assert.equal(w.document.documentElement.dataset.theme, theme);
    }
    for (const mode of ["timed", "count", "row", "hand", "dailyWarm", "burst", "readyTexts"]) {
      click("open-training");
      select("opt-format", mode);
      const form = el("training-form");
      for (const label of form.querySelectorAll("legend, .field > span, option")) {
        assert.ok(label.textContent.trim() && !/undefined|NaN/.test(label.textContent), label.outerHTML);
      }
      const size = el("opt-size").closest("label").querySelector("span");
      assert.equal(size.textContent, lang === "ar" ? "حجم نص التدريب" : "Prompt size");
      submit();
      assert.ok(el("word-track").textContent);
      assert.ok(el("mode-name").textContent);
      for (const button of w.document.querySelectorAll("button")) {
        assert.ok(button.getAttribute("aria-label") || button.textContent.trim(), button.id);
      }
    }
  }
});
test("speed links accept only preset durations and never start a timer on load", async (t) => {
  for (const seconds of ["15", "30", "60", "-1", "86400"]) {
    const app = setup(t, {}, "?lang=en&mode=timed&seconds=" + seconds);
    await wait();
    assert.equal(app.el("clock").textContent, { 15: "15s", 30: "30s", 60: "1:00" }[seconds] ?? "30s");
    assert.equal(app.phase(), "ready");
  }
});
test("passage progress follows corrections and malformed history is preserved", async (t) => {
  const app = setup(t, {}, "/?lang=en&mode=readyTexts");
  await wait();
  assert.equal(app.w.location.href, "http://localhost//");
  const text = app.el("word-track").textContent;
  const progress = app.el("passage-progress");
  assert.equal(progress.max, text.length);
  app.w.localStorage.setItem(history, "{broken");
  app.input(text.slice(0, 3));
  assert.equal(progress.value, 3);
  app.input(text.slice(0, 1));
  assert.equal(progress.value, 1);
  app.time(12000);
  app.input(text);
  await wait();
  assert.equal(app.w.localStorage.getItem(history), "{broken");
  app.click("open-history");
  assert.equal(app.w.document.querySelectorAll(".history-list li").length, 1);
});
test("built starter is exact in both languages and opens the full catalog only on demand", async (t) => {
  for (const lang of ["en", "ar"]) {
    const { el, firstWord, requests, click } = setup(t, {}, "?lang=" + lang, false, true);
    assert.ok(firstWord);
    assert.equal(el("word-track").firstElementChild === firstWord, lang === "en");
    assert.equal(el("meter").childElementCount, 0);
    const rows = json("library/" + lang + ".json");
    assert.equal(el("word-track").textContent, rows[0].text);
    assert.equal(el("mode-name").textContent, rows[0].title);
    assert.deepEqual(requests, []);
    assert.equal(el("keyboard").childElementCount, 0);
    assert.notEqual(el("next-key").textContent, "—");
    click("toggle-guide");
    const firstKey = el("keyboard").querySelector(".keycap");
    assert.ok(firstKey);
    assert.ok(el("keyboard").querySelector(".keycap.next"));
    click("restart");
    assert.equal(el("keyboard").querySelector(".keycap"), firstKey);
    click("next-text");
    await wait();
    assert.equal(el("word-track").textContent, rows[1].text);
    click("library");
    assert.equal(el("passage-choice").options.length, rows.length);
    assert.deepEqual(requests, ["library/" + lang + ".json"]);
  }
});
test("a failed catalog request leaves the starter usable and retries the requested action", async (t) => {
  const { el, w, click, requests } = setup(t, {}, "", true, true);
  click("next-text");
  await wait();
  assert.equal(el("retry").hidden, false);
  assert.equal(el("capture").disabled, false);
  assert.equal(requests.length, 1);
  w.fetch = async (url) => ({ ok: true, json: async () => json(url) });
  click("retry");
  await wait();
  assert.equal(el("word-track").textContent, json("library/en.json")[1].text);
  assert.equal(el("retry").hidden, true);
});
test("native pasted text becomes a private draft without a score or a history write", async (t) => {
  const { w, el, submit, rows, phase } = setup(t, {}, "", false, true);
  const field = el("capture");
  const data = "one two three";
  const before = new w.InputEvent("beforeinput", { inputType: "insertFromPaste", data, cancelable: true });
  field.dispatchEvent(before);
  assert.ok(!before.defaultPrevented);
  field.value = data;
  field.dispatchEvent(new w.InputEvent("input", { inputType: "insertFromPaste", data }));
  await wait();
  assert.equal(phase(), "ready");
  assert.equal(field.value, "");
  assert.equal(el("training-form").querySelector("textarea").value, data);
  assert.equal(rows(), null);
  submit();
  assert.equal(phase(), "ready");
  assert.equal(el("word-track").textContent, data);
  assert.equal(el("passage-progress").parentElement.hidden, true);
  assert.ok(!JSON.stringify(w.localStorage).includes(data));
});

test("typing preferences persist, and the challenge picker stays dormant until requested", async (t) => {
  const { el, select, click, submit, w } = setup(t, {}, "?lang=ar", false, true);
  await wait();
  assert.ok(el("race-template"));
  assert.equal(el("join-input"), null);
  click("open-training");
  await wait();
  select("opt-hitColor", "skyInk");
  select("opt-keyTone", "softTone");
  click("opt-instantMotion");
  submit();
  const saved = JSON.parse(w.localStorage.getItem(training));
  assert.equal(saved.hitColor, "skyInk");
  assert.equal(saved.keyTone, "softTone");
  assert.equal(saved.instantMotion, true);
  assert.equal(w.document.body.dataset.ink, "skyInk");
  assert.ok(w.document.body.classList.contains("instant-motion"));
  click("open-race");
  assert.ok(el("race-dialog").open);
  assert.ok(el("join-input"));
  const sample = el("race-sample").textContent;
  click("race-start");
  assert.ok(el("word-track").textContent.startsWith(sample));
  assert.equal(el("capture").dir, "rtl");
  assert.equal(el("clock").textContent, "٣٠ ث");
});

test("quick time limits keep the prompt, persist and lock until restart", async (t) => {
  const { w, el, click, input, phase } = setup(t, {}, "?lang=ar&mode=timed");
  await wait();
  const group = el("quick-duration");
  const buttons = [...group.children];
  assert.equal(group.hidden, false);
  assert.deepEqual(buttons.map((b) => b.value), ["15", "30", "60", "180", "300", "600"]);
  const prompt = el("word-track").textContent;
  for (const button of buttons) {
    button.click();
    assert.equal(phase(), "ready");
    assert.equal(el("word-track").textContent, prompt);
    assert.equal(group.querySelectorAll('[aria-pressed="true"]').length, 1);
    assert.equal(button.getAttribute("aria-pressed"), "true");
    assert.equal(el("time-progress").max, +button.value);
  }
  assert.equal(el("clock").textContent, "١٠:٠٠");
  assert.equal(JSON.parse(w.localStorage.getItem(training)).durationChoice, "600");
  input(prompt[0]);
  assert.equal(phase(), "running");
  buttons[0].click();
  assert.equal(el("time-progress").max, 600);
  assert.ok(buttons.every((b) => b.disabled));
  click("restart");
  assert.ok(buttons.every((b) => !b.disabled));
  click("daily");
  assert.ok(group.hidden);
});

test("passage browser preserves the selection after a failed search and wraps both ways", async (t) => {
  const { el, input, click, submit } = setup(t, {}, "?lang=ar");
  await wait();
  click("library");
  assert.equal(el("training-dialog-title").textContent, "مكتبة النصوص");
  assert.equal(el("opt-format"), null);
  const list = el("passage-choice");
  const first = list.options[0];
  click("previous-passage");
  assert.equal(list.selectedIndex, list.options.length - 1);
  click("next-passage");
  assert.equal(list.selectedIndex, 0);
  input("شَــاي   الصَّبَاح", "filter-query");
  assert.match(el("passage-preview").textContent, /^أحب/);
  const selected = list.value;
  input("zz999missing", "filter-query");
  assert.equal(list.checkValidity(), false);
  assert.ok(el("next-passage").disabled && el("previous-passage").disabled);
  click("clear-filters");
  assert.equal(list.value, selected);
  assert.equal(first, list.options[0]);
  assert.equal(list.options.length, 347);
  const preview = el("passage-preview").textContent;
  submit();
  assert.equal(el("word-track").textContent, preview);
});

test("reopening a catalog reuses options and discards cancelled filters and selections", async (t) => {
  const { click, el, input, submit } = setup(t, {}, "?lang=ar");
  await wait();
  click("library");
  const option = el("passage-choice").options[1];
  click("next-passage");
  const expected = el("passage-preview").textContent;
  submit();
  click("library");
  assert.equal(el("passage-choice").options[1], option);
  click("next-passage");
  el("training-dialog").close();
  click("library");
  assert.equal(el("passage-preview").textContent, expected);
  input("none999", "filter-query");
  assert.equal(el("passage-choice").options.length, 0);
  el("training-dialog").close();
  click("library");
  assert.equal(el("filter-query").value, "");
  assert.equal(el("passage-choice").options.length, 347);
  assert.equal(el("passage-choice").value, option.value);
  assert.ok(el("passage-choice").checkValidity());
  assert.equal(el("passage-preview").textContent, expected);
});

test("overlapping catalog requests use one fetch and perform only the last action", async (t) => {
  const { w, el, click } = setup(t, {}, "", false, true);
  let attempts = 0;
  let respond;
  w.fetch = () => {
    attempts++;
    return new Promise((resolve) => { respond = resolve; });
  };
  click("library");
  click("quick-test");
  click("quick-test");
  assert.equal(attempts, 1);
  respond({ ok: true, json: async () => json("library/en.json") });
  await wait();
  assert.equal(el("quick-duration").hidden, false);
  assert.equal(el("training-dialog").open, false);
  assert.equal(el("load-message").hidden, true);
});

test("reading pages ship independent CSS without trainer assets", () => {
  for (const lang of ["ar", "en"]) {
    for (const slug of Object.keys(json("content/pages.json")[lang])) {
      const html = read("dist/" + lang + "/" + slug + "/index.html");
      assert.ok(html.includes('class="jump-top" href="#main"'));
      assert.match(html, /href="\.\.\/\.\.\/reader\.css"/);
      assert.doesNotMatch(html, /href="[^"]*\/style\.css"|<script src=/);
    }
  }
});

test("standalone drills and non-text invitations can start with the catalog unavailable", async (t) => {
  for (const lang of ["ar", "en"]) {
    const saved = lang === "ar" ? "ar-daily-v3-1" : "en-daily-v3-1";
    const urls = [
      "?lang=" + lang + "&mode=row&row=home",
      "?lang=" + lang + "&mode=hand",
      ...["N", "C", "S"].map((k) => "#challenge=" + lang[0].toUpperCase() + k + "2-30-0428"),
    ];
    for (const search of urls) {
      const app = setup(t, { [lang + "Passage"]: saved }, search, true, true);
      await wait();
      assert.deepEqual(app.requests, [], search);
      assert.equal(app.phase(), "ready");
      assert.equal(app.w.document.documentElement.lang, lang);
      assert.equal(app.el("word-track").children.length, search.includes("mode=") ? 25 : 64);
      assert.equal(app.el("retry").hidden, true);
      assert.equal(app.el("result-wpm"), null);
      app.click("restart");
      assert.ok(app.el("word-track").textContent);
      assert.deepEqual(app.requests, []);
    }
  }
});

test("timed exercises use only the published topic pools, then restore the saved passage", async (t) => {
  for (const lang of ["en", "ar"]) {
    const rows = json("library/" + lang + ".json");
    const pool = json("dist/library/" + lang + "-speed.json");
    for (const topic of ["daily", "science", "nature", "reading"]) {
      assert.deepEqual(pool[topic], rows.filter((p) => p.source === topic).map((p) => p.text));
    }
    const last = rows.at(-1);
    const app = setup(t, { [lang + "Passage"]: last.id }, "?lang=" + lang + "&mode=timed", false, true);
    await wait();
    const speed = "library/" + lang + "-speed.json";
    assert.deepEqual(app.requests, [speed]);
    assert.equal(app.phase(), "ready");
    app.click("restart");
    app.click("quick-test");
    assert.deepEqual(app.requests, [speed]);
    app.click("library");
    await wait();
    assert.deepEqual(app.requests, [speed, "library/" + lang + ".json"]);
    assert.equal(app.el("passage-preview").textContent, last.text);
    app.submit();
    assert.equal(app.el("word-track").textContent, last.text);
  }
});

test("results mount only at finish and repeated help and result visits stay localized", async (t) => {
  const app = setup(t, {}, "", false, true);
  const { click, el, input, w } = app;
  assert.equal(el("result-wpm"), null);
  assert.equal(w.document.querySelector('[data-i18n="guideTyping"]'), null);
  for (const lang of ["en", "ar", "en"]) {
    w.document.querySelector('[data-lang="' + lang + '"]').click();
    await wait();
    click("help");
    const guide = w.document.querySelectorAll('[data-i18n="guideTyping"]');
    assert.equal(guide.length, 1);
    assert.equal(/[ء-ي]/u.test(guide[0].textContent), lang === "ar");
    click("close-help");
    input(el("word-track").textContent);
    await wait();
    assert.equal(el("result-accuracy").textContent, lang === "ar" ? "١٠٠٪" : "100%");
    assert.equal(w.document.querySelectorAll("#result-wpm").length, 1);
    click("restart");
    assert.equal(app.phase(), "ready");
  }
});

test("timed data falls back to the catalog on invalid content and retries after a full outage", async (t) => {
  const app = setup(t, {}, "", false, true);
  const requests = [];
  app.w.fetch = async (url) => {
    requests.push(url);
    return { ok: true, json: async () => (url.endsWith("-speed.json") ? { daily: [] } : json(url)) };
  };
  app.click("quick-test");
  await wait();
  assert.deepEqual(requests, ["library/en-speed.json", "library/en.json"]);
  assert.equal(app.el("quick-duration").hidden, false);
  assert.equal(app.el("retry").hidden, true);
  const offline = setup(t, {}, "", true, true);
  offline.click("quick-test");
  await wait();
  assert.deepEqual(offline.requests, requests);
  assert.equal(offline.el("retry").hidden, false);
  offline.w.fetch = async (url) => ({ ok: true, json: async () => json("dist/" + url) });
  offline.click("retry");
  await wait();
  assert.equal(offline.el("retry").hidden, true);
  assert.equal(offline.el("quick-duration").hidden, false);
  assert.ok(offline.el("word-track").textContent);
});

test("finishing freezes the score before rendering and the skip link follows the visible view", async (t) => {
  for (const lang of ["ar", "en"]) {
    const app = setup(t, {}, "?lang=" + lang, false, true);
    const skip = app.w.document.querySelector(".skip");
    const prompt = app.el("word-track").textContent;
    const template = app.el("results-template");
    const mount = template.replaceWith.bind(template);
    template.replaceWith = (...nodes) => {
      app.time(90000);
      mount(...nodes);
    };
    assert.equal(skip.hash, "#capture");
    app.input(prompt[0]);
    app.time(60000);
    app.input(prompt);
    await wait();
    assert.equal(app.rows()[0].wpm, Math.round(prompt.length / 5));
    assert.equal(skip.hash, "#results");
    assert.equal(skip.textContent, app.el("page-heading").textContent);
    assert.equal(app.el("results").getAttribute("tabindex"), "-1");
    assert.equal(app.el("results").hidden, false);
    app.click("restart");
    assert.equal(skip.hash, "#capture");
    assert.equal(app.el("capture").disabled, false);
    assert.equal(skip.textContent, lang === "ar" ? "انتقل إلى التدريب" : "Skip to practice");
  }
});

test("a corrected mistake never yields perfect accuracy or a perfect goal", async (t) => {
  assert.equal(Tempo.accuracy(317, 1), 99.7);
  assert.equal(Tempo.accuracy(9999, 1), 99.9);
  assert.equal(Tempo.accuracy(317, 0), 100);
  const { w, el, input, click, select, submit, rows, time } = setup(t, { goalAccuracy: 100 });
  await wait();
  click("open-training");
  select("opt-format", "custom");
  const box = w.document.querySelector("#training-form textarea");
  box.value = Array(53).fill("abcde").join(" ");
  box.dispatchEvent(new w.Event("input"));
  submit();
  input("z");
  input("");
  time(60000);
  input(box.value);
  await wait();
  assert.equal(el("result-accuracy").textContent, "99.7%");
  assert.match(el("diagnostics").textContent, /Keep practicing toward/);
  assert.equal(rows()[0].accuracy, 99.7);
  assert.deepEqual(rows()[0].misses, {});
  assert.match(el("miss-ranking").textContent, /1 miss/);
  click("open-history");
  assert.match(el("history-content").textContent, /excluded from history and backups/);
  assert.doesNotMatch(el("history-content").textContent, /No missed keys saved|Clean personal best/);
  assert.match(el("diagnostics").textContent, /New high-accuracy personal best/);
});

test("history explains the accuracy threshold and separates private misses from saved keys", async (t) => {
  for (const lang of ["en", "ar"]) {
    const { w, click, el } = setup(t, {}, "?lang=" + lang);
    await wait();
    const record = { date: new Date().toISOString(), lang, duration: 15, wpm: 42, accuracy: 99.7 };
    const saved = [
      { ...record, format: "custom", misses: {} },
      { ...record, format: "targeted", misses: {} },
      { ...record, format: "timed", misses: { q: 2 } },
    ];
    w.localStorage.setItem(history, JSON.stringify(saved));
    click("open-history");
    const panel = el("history-content");
    assert.match(panel.textContent, lang === "en" ? /97% accuracy or higher/ : /٩٧٪ فأعلى/);
    assert.match(panel.textContent, lang === "en" ? /Custom text and targeted practice/ : /النصوص الخاصة والتدريب الموجّه/);
    assert.match(panel.textContent, lang === "en" ? /q · 2/ : /q · ٢/);
    assert.deepEqual(JSON.parse(w.localStorage.getItem(history)), saved);
  }
});

test("poetry is searchable without changing seeded text challenges", () => {
  for (const lang of ["en", "ar"]) {
    const rows = json("library/" + lang + ".json");
    const previous = rows.filter((row) => !row.poetrySource);
    const poems = Tempo.filter(rows, { category: "poetry" });
    assert.equal(poems.length, 3);
    for (const row of poems) {
      const query = row.title.split(" — ")[0];
      assert.deepEqual(Tempo.filter(rows, { category: "poetry", query }), [row]);
      assert.equal(new URL(row.poetrySource).hostname, lang === "ar" ? "ar.wikisource.org" : "www.gutenberg.org");
    }
    for (const level of [1, 2]) {
      const firstWords = (library) => {
        const words = Tempo.challengeWords({ lang, level, edition: 42, topic: "T" }, library);
        return Array.from({ length: 100 }, () => words.next().value);
      };
      assert.deepEqual(firstWords(rows), firstWords(previous));
    }
  }
});

test("Blake follows the opening stanza of Gutenberg eBook 1934", () => {
  const row = json("library/en.json").find((p) => p.id === "en-poem-blake");
  assert.equal(row.title, "William Blake — The Tiger");
  assert.equal(row.poetrySource, "https://www.gutenberg.org/ebooks/1934");
  assert.match(row.text, /^Tiger, tiger, burning bright .* Could frame thy fearful symmetry\?$/);
  assert.match(Tempo.poemCredit(row), /The Tyger.*#1934/);
});
