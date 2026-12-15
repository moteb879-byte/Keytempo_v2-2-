import { once } from "node:events";
import { mkdirSync, writeFileSync } from "node:fs";
import { webkit } from "playwright";
import { serve } from "./server.mjs";
const server = serve();
await once(server, "listening");
const root = "http://127.0.0.1:" + server.address().port;
let browser;
const report = [];
async function audit(page, key) {
  const result = await page.evaluate(async () => {
    const results = await window.axe.run(document, {
      runOnly: {
        type: "tag",
        values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"],
      },
    });
    return {
      width: document.documentElement.clientWidth,
      overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      passes: results.passes.length,
      incomplete: results.incomplete.map((r) => r.id),
      violations: results.violations.map((r) => ({
        id: r.id,
        impact: r.impact,
        nodes: r.nodes.map((n) => [n.target.join(" "), n.failureSummary]),
      })),
    };
  });
  report.push({ key, ...result });
}
try {
  browser = await webkit.launch();
  const page = await browser.newPage({ reducedMotion: "reduce" });
  await page.addInitScript({ path: "node_modules/axe-core/axe.min.js" });
  for (const lang of ["en", "ar"]) {
    await page.setViewportSize({ width: lang === "ar" ? 360 : 1280, height: 850 });
    await page.goto(root + "/?lang=" + lang);
    await page.waitForSelector(".word");
    for (const theme of ["slate", "paper", "terminal"]) {
      await page.selectOption("#theme-select", theme);
      await audit(page, lang + "-" + theme);
    }
    await page.selectOption("#theme-select", "slate");
    for (const name of ["library", "open-history", "help"]) {
      await page.click("#" + name);
      await page.waitForSelector("dialog[open]");
      await audit(page, lang + "-" + name);
      await page.keyboard.press("Escape");
    }
    await page.click("#open-training");
    await page.selectOption("#opt-format", "custom");
    await page.fill("#training-form textarea", lang === "ar" ? "قلم" : "pen");
    await page.click(".training-actions button");
    await page.keyboard.insertText("x");
    await page.keyboard.insertText(lang === "ar" ? "لم" : "en");
    await page.waitForSelector("#result-accuracy");
    await audit(page, lang + "-result");
    for (const slug of [
      "library",
      "accuracy",
      "articles",
      "arabic-test",
      "about",
      "contact",
      "faq",
      "privacy",
    ]) {
      await page.goto(root + "/" + lang + "/" + slug + "/");
      await audit(page, lang + "/" + slug);
    }
  }
  mkdirSync("artifacts", { recursive: true });
  writeFileSync("artifacts/axe.json", JSON.stringify(report, null, 2));
  const problems = report.filter((r) => r.overflow || r.violations.length);
  console.log(report.length + " screens, " + problems.length + " with issues");
  for (const r of problems)
    console.log(r.key, r.overflow ? "overflow" : "", r.violations.map((v) => v.id).join(","));
  if (problems.length) process.exitCode = 1;
} finally {
  await browser?.close();
  server.close();
}
