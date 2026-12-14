// Compare the synchronous input handler on the same legacy passage in both builds.
// No layout, paint, speech or network timings are included in this JSDOM microbenchmark.
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { gzipSync } from "node:zlib";
import { JSDOM } from "jsdom";
const original = "ae74d3fa402432d8dd02f3654fc1d4ef81c8b27f";
const baseline = Object.fromEntries(
  ["index.html", "style.css", "script.js"].map((file) => [
    file,
    execFileSync("git", ["show", original + ":" + file]),
  ]),
);
const files = Object.keys(baseline);
const read = (name) => readFileSync("dist/" + name);
const total = (arr) => arr.reduce((n, buf) => n + gzipSync(buf).length, 0);
console.log("gzip bytes", {
  baseline: total(Object.values(baseline)),
  shell: total([...files, "core.js"].map(read)),
  en: total([read("library/en.json")]),
  ar: total([read("library/ar.json")]),
});
async function run(old) {
  const readFile = (file) => (old ? baseline[file] : read(file));
  const dom = new JSDOM(readFile("index.html").toString(), {
    url: "http://localhost/",
    runScripts: "outside-only",
    pretendToBeVisual: true,
  });
  const w = dom.window;
  w.matchMedia = () => ({ matches: true });
  w.Range.prototype.getClientRects = () => [];
  w.fetch = async (file) => ({ ok: true, json: async () => JSON.parse(read(file)) });
  w.localStorage.setItem(
    "keytempo.training.v3",
    JSON.stringify({ format: "readyTexts", enPassage: "letter" }),
  );
  w.eval((old ? "" : read("core.js").toString() + "\n;") + readFile("script.js"));
  await new Promise((resolve) => setImmediate(resolve));
  const get = (id) => w.document.getElementById(id);
  const text = get("word-track").textContent.slice(0, 350);
  if (text.length !== 350 || !text.startsWith("While sorting")) throw Error("invalid fixture");
  const input = get("capture");
  const results = [];
  for (let n = 0; n < 6; n++) {
    get("restart").click();
    const now = performance.now();
    for (const c of text) {
      input.value += c;
      input.dispatchEvent(new w.Event("input"));
    }
    results.push(performance.now() - now);
    if (get("live-accuracy").textContent !== "100%") throw Error("incorrect score");
  }
  dom.window.close();
  return results.slice(1).map((n) => Math.round(n * 10) / 10);
}
for (const old of [true, false]) {
  const values = await run(old);
  console.log(
    old ? "baseline" : "V3",
    values,
    "median ms/350 inputs",
    values.slice().sort((a, b) => a - b)[2],
  );
}
