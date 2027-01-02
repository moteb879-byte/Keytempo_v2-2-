import { chromium, webkit } from "playwright";
import { preview } from "./server.mjs";
import fs from "node:fs";
import assert from "node:assert/strict";
const { server, url } = await preview(0);
try {
  for (const engine of [chromium, webkit]) {
    const browser = await engine.launch();
    try {
      for (const lang of ["ar", "en"]) {
        const p = await browser.newPage({
          viewport: { width: 390, height: 740 },
          reducedMotion: "reduce",
        });
        const passage = JSON.parse(
          fs.readFileSync("library/" + lang + ".json"),
        ).at(-1);
        await p.addInitScript(
          ({ lang, passage }) => {
            const rows = Array.from({ length: 100 }, (_, i) => ({
              lang,
              format: "readyTexts",
              passageId: passage.id,
              passageTitle: passage.title,
              date: new Date(1760000000000 + i * 1000).toISOString(),
              duration: 30,
              wpm: 40 + i,
              accuracy: 99.7,
              misses: { a: 1, b: 4 },
            }));
            localStorage.setItem("keytempo.history.v3", JSON.stringify(rows));
          },
          { lang, passage },
        );
        await p.goto(
          new URL("/?lang=" + lang + "&mode=readyTexts&id=" + passage.id, url)
            .href,
        );
        await p.waitForFunction(
          (t) => document.getElementById("mode-name").textContent === t,
          passage.title,
        );
        const stats = await p.evaluate(async () => {
          const btn = document.querySelector("#open-history"),
            dlg = document.querySelector("#history-dialog");
          const times = [];
          let y, view, count;
          for (let k = 0; k < 14; k++) {
            const before = performance.now();
            btn.click();
            const clear = dlg
              .querySelector("[data-i18n=clear]")
              .getBoundingClientRect();
            times.push(performance.now() - before);
            y = Math.round(clear.bottom);
            view = Math.round(dlg.getBoundingClientRect().bottom);
            count = dlg.querySelectorAll(".history-list li").length;
            dlg.close();
            await new Promise((resolve) => requestAnimationFrame(resolve));
          }
          const sorted = times.slice(3).sort((a, b) => a - b);
          return {
            count,
            y,
            view,
            medianMs: +sorted[5].toFixed(2),
            samples: sorted.map((v) => +v.toFixed(2)),
          };
        });
        await p.click("#open-history");
        if (stats.count < 100) await p.click("[data-i18n=olderAttempts]");
        assert.equal(await p.locator(".history-list li").count(), 100);
        assert.equal(
          await p.evaluate(
            () =>
              JSON.parse(localStorage.getItem("keytempo.history.v3")).length,
          ),
          100,
        );
        console.log(engine.name(), lang, JSON.stringify(stats));
        await p.close();
      }
    } finally {
      await browser.close();
    }
  }
} finally {
  server.close();
}
