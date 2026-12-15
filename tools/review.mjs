import { webkit } from "playwright";
import { once } from "node:events";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { serve } from "./server.mjs";

const server = serve();
await once(server, "listening");
const root = "http://127.0.0.1:" + server.address().port;
const report = { widths: [320, 360, 768, 1024, 1440], screens: 0, passages: {}, errors: [], external: [] };
let browser;
try {
  browser = await webkit.launch();
  const page = await browser.newPage({ reducedMotion: "reduce" });
  page.on("pageerror", (e) => report.errors.push(e.message));
  page.on("request", (r) => {
    if (!r.url().startsWith(root + "/") && !/^(blob|data):/.test(r.url())) report.external.push(r.url());
  });
  const paths = [...readFileSync("dist/sitemap.xml", "utf8").matchAll(/<loc>(.*?)<\/loc>/g)].map(
    (m) => new URL(m[1]).pathname,
  );
  for (const path of [...paths, "/404.html"]) {
    await page.goto(root + path);
    if (path === "/") await page.waitForSelector(".word");
    for (const width of report.widths) {
      await page.setViewportSize({ width, height: 900 });
      const extra = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      if (extra > 0) report.errors.push({ path, width, extra });
      report.screens++;
      if (
        (width === 360 || width === 1440) &&
        ["/", "/ar/accuracy/", "/en/library/", "/ar/faq/", "/en/articles/", "/ar/arabic-test/"].includes(path)
      )
        await page.screenshot({
          path:
            "artifacts/review/" +
            (path === "/" ? "studio" : path.split("/").slice(1, 3).join("-")) +
            "-" +
            width +
            ".png",
          fullPage: true,
        });
    }
  }
  console.log("Reflow screens", report.screens, "errors", report.errors);
  for (const lang of ["ar", "en"]) {
    const rows = JSON.parse(readFileSync("library/" + lang + ".json", "utf8"));
    await page.goto(root + "/?lang=" + lang + "&mode=readyTexts");
    await page.waitForSelector(".word");
    // The full catalog and picker code are loaded on first use.
    await page.click("#library");
    await page.waitForSelector("#passage-choice");
    await page.keyboard.press("Escape");
    let verified = 0;
    for (let i = 0; i < rows.length; i += 20) {
      verified += await page.evaluate(
        (batch) => {
          const get = (id) => document.getElementById(id);
          for (const p of batch) {
            get("library").click();
            const select = get("passage-choice");
            select.value = p.id;
            select.dispatchEvent(new Event("change", { bubbles: true }));
            if (get("passage-preview").textContent !== p.text) throw Error("Preview " + p.id);
            get("training-form").requestSubmit();
            if (
              get("word-track").textContent !== p.text ||
              get("mode-name").textContent !== p.title ||
              get("training-dialog").open
            )
              throw Error("Prompt " + p.id);
          }
          return batch.length;
        },
        rows.slice(i, i + 20),
      );
    }
    report.passages[lang] = verified;
    assert.equal(verified, rows.length);
    console.log(lang, verified, "preview and prompt matches");
  }
  assert.deepEqual(report.errors, []);
  assert.deepEqual(report.external, []);
} finally {
  mkdirSync("artifacts", { recursive: true });
  writeFileSync("artifacts/review.json", JSON.stringify(report, null, 2));
  await browser?.close();
  server.close();
}
