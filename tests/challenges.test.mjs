import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import Tempo from "../core.js";

test("challenge presets reproduce all 72 combinations and ignore pace when generating text", () => {
  let combinations = 0;
  for (const lang of ["ar", "en"]) {
    const rows = JSON.parse(readFileSync("library/" + lang + ".json", "utf8"));
    const sample = (race) => {
      const stream = Tempo.challengeWords(race, rows);
      return Array.from({ length: 96 }, () => stream.next().value);
    };
    for (const track of "TNCS")
      for (const level of [1, 2, 3])
        for (const seconds of [10, 30, 60]) {
          const id = lang[0].toUpperCase() + track + level + "-" + seconds + "-0428";
          const race = Tempo.parseChallenge(id);
          const words = sample(race);
          assert.equal(race.lang, lang);
          assert.equal(race.level, level);
          assert.equal(race.seconds, seconds);
          assert.ok(words.every((w) => w.length && !/\s/u.test(w)));
          assert.deepEqual(sample(Tempo.parseChallenge(id + "-50")), words);
          assert.notDeepEqual(sample(Tempo.parseChallenge(id.replace("0428", "4820"))), words);
          if (track === "N") assert.ok(words.every((w) => /^\d/.test(w)));
          if (track === "C") assert.ok(words.some((w) => /[=(]/.test(w)));
          if (track === "S" && lang === "ar") assert.match(words.join(" "), /[ء-ي]/u);
          combinations++;
        }
  }
  assert.equal(combinations, 72);
});

test("codes admit Arabic numerals and a bounded target, never accept a pasted prompt", () => {
  assert.deepEqual(Tempo.parseChallenge("  as٢-٣٠-٠٤٢٨-١٥ "), {
    id: "AS2-30-0428",
    lang: "ar",
    topic: "S",
    level: 2,
    seconds: 30,
    edition: 428,
    goal: 15,
  });
  for (const invalid of [
    null,
    false,
    "",
    "AT4-30-0101",
    "EV2-30-1234",
    "ET1-300-0123",
    "AT1-10-0090-0",
    "AT1-10-0101-1000",
    "AT1-10-0101<script>",
    "private text",
  ])
    assert.equal(Tempo.parseChallenge(invalid), null);
});

test("podium separates language, track, duration and difficulty, with a rolling local calendar and accuracy tiebreaker", () => {
  const now = new Date(2026, 5, 30, 11).getTime();
  const race = Tempo.parseChallenge("AS2-30-0428");
  function run(days, wpm, accuracy, challengeId = race.id) {
    const preset = Tempo.parseChallenge(challengeId);
    const date = new Date(2026, 5, 30 - days, 1).toISOString();
    return { date, wpm, accuracy, format: "race", challengeId, lang: preset.lang, duration: preset.seconds };
  }
  const rows = [
    run(0, 50, 95),
    run(6, 50, 97, "AS2-30-0001"),
    run(7, 55, 97),
    run(29, 64, 99),
    run(30, 88, 98),
    run(-1, 93, 100),
    run(0, 92, 100, "ES2-30-1212"),
    run(0, 80, 99, "AS2-10-1212"),
    run(0, 70, 98, "AS3-30-1212"),
    run(0, 74, 100, "AT2-30-1212"),
  ];
  assert.deepEqual(Tempo.podium(rows, race, 7, now), [rows[1], rows[0]]);
  assert.deepEqual(Tempo.podium(rows, race, 30, now), [rows[3], rows[2], rows[1]]);
  assert.equal(Tempo.podium([], race, 7, now).length, 0);
});

test("race history round-trips preset ID only and rejects mismatches without breaking older backups", () => {
  const record = {
    format: "race",
    challengeId: "EN3-10-4000",
    date: "2026-01-05T06:00:00Z",
    lang: "en",
    wpm: 24,
    accuracy: 99,
    duration: 10,
    typed: "private",
    goal: 34,
  };
  const parse = (r) =>
    Tempo.backup(
      { version: 1, language: "en", history: [r], settings: {}, training: {}, bests: {} },
      {},
      { hitColor: "mintInk" },
    );
  const backup = parse(record);
  assert.equal(backup.history[0].challengeId, record.challengeId);
  assert.equal(backup.training.hitColor, "mintInk");
  assert.ok(!JSON.stringify(backup).includes("private"));
  assert.equal(backup.history[0].goal, undefined);
  for (const patch of [
    { lang: "ar" },
    { duration: 30 },
    { challengeId: null },
    { challengeId: "EN3-10-4000-12" },
  ])
    assert.throws(() => parse({ ...record, ...patch }));
  assert.equal(parse({ ...record, format: "timed", duration: 30 }).history[0].challengeId, undefined);
});
