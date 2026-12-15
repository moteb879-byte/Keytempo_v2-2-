import lighthouse from "lighthouse";
import puppeteer from "puppeteer-core";
import { resolve, join } from "node:path";
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { once } from "node:events";
import { serve, project, verifyPage } from "./server.mjs";
process.chdir(project);
const { browsers } = JSON.parse(readFileSync("node_modules/playwright-core/browsers.json", "utf8"));
const rev = browsers.find((b) => b.name === "chromium-headless-shell").revision;
const shell = process.env.KIT_BROWSER === "shell";
const path = process.env.PLAYWRIGHT_BROWSERS_PATH || resolve(".browsers");
const { chromium } = await import("playwright");
const executablePath = shell
  ? join(path, "chromium_headless_shell-" + rev, "chrome-headless-shell-win64", "chrome-headless-shell.exe")
  : chromium.executablePath();
const output = process.env.KEYTEMPO_RESULTS || "artifacts";
const server = serve(0, process.env.BASELINE_DIR || undefined);
await once(server, "listening");
let browser;
try {
  browser = await puppeteer.launch({
    executablePath,
    headless: shell ? "shell" : true,
    pipe: true,
    timeout: 20000,
  });
  const routes = process.env.BASELINE_DIR
    ? [["baseline", "/"]]
    : [
        ["v3", "/"],
        ["ar-library", "/ar/library/"],
        ["en-guide", "/en/accuracy/"],
      ];
  for (const [prefix, route] of routes) {
    const page = await browser.newPage();
    const { url, title } = process.env.BASELINE_DIR
      ? { url: "http://127.0.0.1:" + server.address().port + route }
      : await verifyPage(server, route);
    const categories = ["performance", "accessibility", "seo", "best-practices"];
    const result = await lighthouse(url, { output: "html", onlyCategories: categories }, undefined, page);
    if (!result || result.lhr.runtimeError)
      throw Error(result?.lhr.runtimeError?.message || "Incomplete audit");
    const { lhr } = result;
    if (!process.env.BASELINE_DIR && (lhr.finalDisplayedUrl !== url || (await page.title()) !== title))
      throw Error("Lighthouse reached a different page: " + lhr.finalDisplayedUrl);
    const scores = Object.fromEntries(categories.map((k) => [k, lhr.categories[k].score]));
    if (!Object.values(scores).every(Number.isFinite)) throw Error("Missing scores");
    const metrics = Object.fromEntries(
      [
        "first-contentful-paint",
        "largest-contentful-paint",
        "speed-index",
        "cumulative-layout-shift",
        "total-blocking-time",
        "mainthread-work-breakdown",
      ].map((k) => [k, lhr.audits[k].numericValue]),
    );
    const issues = Object.values(lhr.audits)
      .filter((a) => a.score !== null && a.score < 1)
      .map((a) => ({ id: a.id, score: a.score }));
    mkdirSync(output, { recursive: true });
    writeFileSync(join(output, prefix + ".html"), result.report);
    writeFileSync(
      join(output, prefix + ".json"),
      JSON.stringify(
        { route, url, title, scores, metrics, issues, version: lhr.lighthouseVersion, time: lhr.fetchTime },
        null,
        2,
      ),
    );
    console.log({ route, scores, metrics });
    if (!process.env.BASELINE_DIR && Object.values(scores).some((score) => Math.round(score * 100) < 95))
      process.exitCode = 1;
    await page.close();
  }
} finally {
  await browser?.close();
  server.close();
}
