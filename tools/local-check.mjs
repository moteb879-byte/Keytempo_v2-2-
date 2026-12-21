// The PowerShell wrapper resolves an installed Chromium shell. Run both suites
// independently and isolate reports from every earlier run, including failed runs.
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync, openSync, closeSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { preview, project } from "./server.mjs";

process.chdir(project);

const [, , browsers, port, keepOpen] = process.argv;
if (!browsers || !/^\d+$/.test(port)) throw Error("Run tools/verify.ps1 from PowerShell.");
const started = new Date().toISOString();
const parent = resolve("artifacts/local");
const dir = join(parent, started.replace(/[:.]/g, "-") + "-" + process.pid);
mkdirSync(dir, { recursive: true });
console.log("Results  " + dir);
const env = {
  ...process.env,
  PLAYWRIGHT_BROWSERS_PATH: browsers,
  KEYTEMPO_RESULTS: dir,
  KIT_BROWSER: "shell",
  KEYTEMPO_ENGINE: "chromium",
  PLAYWRIGHT_HTML_OPEN: "never",
};
for (const key of [
  "BASELINE_DIR",
  "PLAYWRIGHT_JSON_OUTPUT_NAME",
  "PLAYWRIGHT_JSON_OUTPUT_DIR",
  "PLAYWRIGHT_JSON_OUTPUT_FILE",
  "PLAYWRIGHT_HTML_OUTPUT_DIR",
  "PLAYWRIGHT_HTML_REPORT",
])
  delete env[key];

async function run(name, args) {
  console.log("Running " + name + " ...");
  const fd = openSync(join(dir, name + ".log"), "w");
  try {
    const result = await new Promise((done) => {
      const child = spawn(process.execPath, args, { env, windowsHide: true, stdio: ["ignore", fd, fd] });
      child.once("error", (error) => {
        writeFileSync(fd, String(error));
        done(-1);
      });
      child.once("close", (code) => done(code ?? -1));
    });
    console.log(name + " exit " + result);
    return result;
  } finally {
    closeSync(fd);
  }
}
function json(name) {
  try {
    return JSON.parse(readFileSync(join(dir, name + ".json"), "utf8"));
  } catch {
    return null;
  }
}
function digest() {
  const hash = createHash("sha256");
  for (const name of readdirSync("dist", { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name))
    .sort()) {
    hash.update(name).update("\0").update(readFileSync(name));
  }
  return hash.digest("hex");
}
function write(name, data) {
  writeFileSync(join(dir, name), JSON.stringify(data, null, 2) + "\n");
}
// Two HTTP checks and seven trainer scenarios at each of three viewport widths.
const requiredBrowserTests = 2 + 7 * 3;
const report = {
  requiredBrowserTests,
  started,
  directory: dir,
  project,
  node: process.version,
  preview: "BLOCKED",
  playwright: "BLOCKED",
  lighthouse: "BLOCKED",
  pages: [],
};
const categories = ["performance", "accessibility", "best-practices", "seo"];
let live;
try {
  report.buildExit = await run("build", ["tools/build.mjs"]);
  if (report.buildExit !== 0) throw Error("Build failed. See build.log.");
  report.buildSHA256 = digest();
  try {
    live = await preview(Number(port));
    const { url, checks } = live;
    write("preview.json", { project, url, checks });
    console.log("Preview verified  " + url);
    report.preview = "PASS";
    report.url = url;
  } catch (error) {
    report.previewError = error.message;
  }
  report.playwrightExit = await run("playwright", [
    "node_modules/@playwright/test/cli.js",
    "test",
    "--output=" + join(dir, "test-results"),
  ]);
  const pw = json("playwright");
  const stats = pw?.stats;
  if (stats) {
    report.stats = stats;
    report.playwrightRoot = pw.config.rootDir;
    const failed = [];
    function collect(suites) {
      for (const suite of suites) {
        for (const spec of suite.specs)
          for (const t of spec.tests) {
            if (t.status === "unexpected")
              failed.push(t.results.flatMap((r) => r.errors.map((e) => e.message)).join("\n"));
          }
        collect(suite.suites || []);
      }
    }
    collect(pw.suites);
    report.playwright =
      report.playwrightExit === 0 &&
      resolve(report.playwrightRoot) === resolve("tests") &&
      stats.expected === requiredBrowserTests &&
      !stats.unexpected &&
      !stats.skipped &&
      !stats.flaky &&
      pw.errors.length === 0
        ? "PASS"
        : resolve(report.playwrightRoot) !== resolve("tests") ||
            failed.some((message) => !message.includes("browserType.launch"))
          ? "FAIL"
          : "BLOCKED";
  }
  report.lighthouseExit = await run("lighthouse", ["tools/audit.mjs"]);
  for (const [file, route] of [
    ["v3", "/"],
    ["ar-library", "/ar/library/"],
    ["en-guide", "/en/accuracy/"],
  ]) {
    const data = json(file);
    if (
      !data ||
      data.route !== route ||
      !categories.every(
        (k) => Number.isFinite(data.scores?.[k]) && data.scores[k] >= 0 && data.scores[k] <= 1,
      )
    )
      continue;
    const scores = categories.map((k) => Math.round(data.scores[k] * 100));
    report.pages.push({
      route,
      url: data.url,
      title: data.title,
      scores,
      metrics: data.metrics,
      html: file + ".html",
    });
  }
  report.lighthouse = report.pages.some((p) => p.scores.some((n) => n < 95))
    ? "FAIL"
    : report.pages.length === 3 && report.lighthouseExit === 0
      ? "PASS"
      : "BLOCKED";
  if (digest() !== report.buildSHA256) throw Error("Build changed during the run. Repeat on a stable build.");
} catch (error) {
  report.error = error.message;
  console.error(error.message);
}
report.finished = new Date().toISOString();
const ok = !report.error && [report.preview, report.playwright, report.lighthouse].every((v) => v === "PASS");
const baseline = JSON.parse(readFileSync("docs/lighthouse-interim.json", "utf8"));
const home = report.pages.find((p) => p.route === "/");
const metrics = {
  "first-contentful-paint": "FCP (ms)",
  "largest-contentful-paint": "LCP (ms)",
  "speed-index": "Speed Index (ms)",
  "total-blocking-time": "TBT (ms)",
  "cumulative-layout-shift": "CLS",
};
const compare = (name, before, after) => {
  const format = (value) => (Number.isFinite(value) ? Number(value.toFixed(3)) : "—");
  return ["", name, format(before), format(after), format(after - before), ""].join(" | ");
};
const comparison = [
  "",
  "## مقارنة الرئيسية مع الجولة " + baseline.run,
  "",
  "| المؤشر | قبل | بعد | الفرق |",
  "|---|---|---|---|",
  ...["Performance", "Accessibility", "Best Practices", "SEO"].map((name, i) =>
    compare(name, baseline.pages[0].scores[i], home?.scores[i]),
  ),
  ...Object.entries(metrics).map(([key, name]) =>
    compare(name, baseline.pages[0].metrics[key], home?.metrics?.[key]),
  ),
  "",
  "تشير الشرطة إلى قياس غير متاح. القيم الزمنية بالمللي ثانية، وCLS بلا وحدة.",
];
const lines = [
  "# Keytempo V3.0 · التحقق المحلي",
  "",
  started,
  "",
  "مشروع Keytempo · `" + project + "`",
  "مجلد النتائج `" + dir + "`",
  "",
  "المعاينة " + report.preview + " " + (report.url || report.previewError || ""),
  "",
  "Playwright Chromium · " + report.playwright + " · " + (report.stats?.expected ?? 0) + "/" + requiredBrowserTests,
  "",
  "Lighthouse · " + report.lighthouse + " · الحد الأدنى 95 في كل فئة لكل صفحة",
  "",
  "| المسار | الأداء | الإتاحة | أفضل الممارسات | SEO |",
  "|---|---|---|---|---|",
  ...report.pages.map((p) => "| " + p.route + " | " + p.scores.join(" | ") + " |"),
  "",
  report.pages.length < 3 ? "لم تكتمل القياسات الثلاثة. راجع lighthouse.log." : "",
  "مسار اختبارات Playwright · `" + (report.playwrightRoot || "—") + "`",
  "",
  ...report.pages.map((p) => "- " + p.title + " · " + p.url),
  ...comparison,
  report.error || "",
  ok
    ? "اجتازت هذه النسخة اختبارات المتصفح المحلية. لا يشمل ذلك اعتماد النطاق أو النشر."
    : "الاعتماد معلّق. راجع playwright.log وlighthouse.log.",
  "",
  "بصمة البناء SHA-256 · " + (report.buildSHA256 || "—"),
  "",
].join("\n");
write("summary.json", report);
// Windows PowerShell 5.1 detects UTF-8 automatically when the file has a BOM.
writeFileSync(join(dir, "REPORT.md"), "\uFEFF" + lines);
writeFileSync(join(parent, "LATEST.md"), "\uFEFF" + lines);
console.log(
  "Playwright " + report.playwright + " | Lighthouse " + report.lighthouse + " | Preview " + report.preview,
);
console.log("Report   " + join(dir, "REPORT.md"));
if (!ok) process.exitCode = 1;
if (live && keepOpen === "--preview") {
  console.log("Preview stays open at " + live.url + " (Ctrl+C to stop).");
} else live?.server.close();
