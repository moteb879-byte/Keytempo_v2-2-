// A repeatable supplement to editorial review and the exact-match library test.
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import Tempo from "../core.js";

const report = {};
function words(text) {
  return text
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[\p{M}ـ]/gu, "")
    .match(/[\p{L}\p{N}]+/gu);
}
for (const language of ["ar", "en"]) {
  const source = readFileSync("library/" + language + ".json");
  const rows = JSON.parse(source);
  assert.deepEqual(JSON.parse(readFileSync("dist/library/" + language + ".json", "utf8")), rows);
  const added = rows.filter((row) => row.id.includes("-v3-"));
  assert.ok(added.length >= 300);
  const categories = {};
  for (const category of Tempo.categories) {
    const group = added.filter((row) => row.category === category);
    const levels = Object.fromEntries(
      Tempo.levels.map((level) => [level, group.filter((row) => row.difficulty === level).length]),
    );
    assert.ok(group.length >= 30 && Object.values(levels).every((n) => n > 0), language + "/" + category);
    categories[category] = levels;
  }
  const titles = new Set(),
    texts = new Set(),
    sets = [];
  let max = 0,
    closest = [],
    comparisons = 0;
  for (const row of rows) {
    const title = words(row.title).join(" ");
    const tokens = words(row.text),
      key = tokens.join(" ");
    assert.ok(!titles.has(title) && !texts.has(key), row.id);
    titles.add(title);
    texts.add(key);
    const unique = new Set(tokens);
    for (const [id, previous] of sets) {
      comparisons++;
      let shared = 0;
      for (const word of unique) if (previous.has(word)) shared++;
      const similarity = shared / (unique.size + previous.size - shared);
      if (similarity > max) {
        max = similarity;
        closest = [id, row.id];
      }
    }
    sets.push([row.id, unique]);
  }
  const counts = rows.map((row) => row.wordCount);
  report[language] = {
    sha256: createHash("sha256").update(source).digest("hex"),
    total: rows.length,
    added: added.length,
    preserved: rows.length - added.length,
    uniqueTitles: titles.size,
    uniqueTexts: texts.size,
    minWords: Math.min(...counts),
    maxWords: Math.max(...counts),
    comparisons,
    highestWordSetJaccard: Number(max.toFixed(4)),
    closest,
    levelsByCategoryNew: categories,
  };
  console.log(language, rows.length, added.length, comparisons, max, closest);
}
writeFileSync("docs/library-report.json", JSON.stringify(report, null, 2) + "\n");
