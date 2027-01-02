import { chromium, webkit } from "playwright";
import { preview } from "../tools/server.mjs";
import assert from "node:assert/strict";

const { server, url } = await preview(0);
const origin = new URL(url).origin;
const widths = [320, 360, 375, 390, 412, 768, 1024, 1366, 1440, 1920, 2560];
try {
  for (const engine of [chromium, webkit]) {
    const browser = await engine.launch();
    try {
      for (const lang of ["ar", "en"]) {
        const page = await browser.newPage({
          reducedMotion: "reduce",
          hasTouch: true,
        });
        page.setDefaultTimeout(5000);
        const errors = [];
        page.on("pageerror", (e) => errors.push(e.message));
        await page.route("**/*", (r) =>
          new URL(r.request().url()).origin === origin
            ? r.continue()
            : r.abort(),
        );
        await page.addInitScript(() => {
          window.blocked = [];
          document.addEventListener("securitypolicyviolation", (e) =>
            window.blocked.push(e.effectiveDirective),
          );
        });
        await page.goto(origin + "/?lang=" + lang);
        for (const width of widths) {
          try {
            await page.setViewportSize({
              width,
              height: width === 1024 ? 576 : 820,
            });
            await page.waitForSelector("body[data-phase=ready]");
            assert.equal(
              await page.getAttribute("html", "dir"),
              lang === "ar" ? "rtl" : "ltr",
            );
            const check = async (selector) => {
              const issues = await page.evaluate((sel) => {
                const bad = [];
                if (document.documentElement.scrollWidth > innerWidth + 1)
                  bad.push("overflow");
                const rects = [];
                for (const el of document.querySelectorAll(sel)) {
                  const r = el.getBoundingClientRect();
                  if (
                    r.width < 24 ||
                    r.height < 24 ||
                    r.left < -1 ||
                    r.right > innerWidth + 1
                  )
                    bad.push(el.id || el.className);
                  if (
                    rects.some(
                      (p) =>
                        p.left < r.right &&
                        p.right > r.left &&
                        p.top < r.bottom &&
                        p.bottom > r.top,
                    )
                  )
                    bad.push("overlap");
                  rects.push(r);
                }
                return bad;
              }, selector);
              assert.deepEqual(issues, []);
            };
            await check(
              "#quick-test,#library,#open-race,#open-leaders,#open-history,#open-training",
            );
            await page.locator("#open-training").press("Enter");
            await page.waitForSelector("#training-dialog[open]");
            await check(
              "#training-dialog .close,#training-dialog select:not([hidden])#opt-format",
            );
            await page.keyboard.press("Escape");
            await page.locator("#open-history").tap();
            await page.waitForSelector(
              "#history-dialog[open] .history-privacy",
            );
            await check("#history-dialog .close");
            await page.keyboard.press("Escape");
            await page.selectOption(
              "#theme-select",
              ["paper", "terminal", "slate"][widths.indexOf(width) % 3],
            );
            assert.deepEqual(await page.evaluate(() => window.blocked), []);
            assert.deepEqual(errors, []);
            console.log("PASS", engine.name(), lang, width);
          } catch (err) {
            console.log(
              "FAIL",
              engine.name(),
              lang,
              width,
              err.message.slice(0, 135).replaceAll("\n", " "),
            );
            process.exitCode = 1;
            await page.goto(origin + "/?lang=" + lang);
          }
        }
        await page.close();
      }
    } finally {
      await browser.close();
    }
  }
  for (const engine of [chromium, webkit]) {
    const b = await engine.launch();
    try {
      for (const lang of ["ar", "en"]) {
        const p = await b.newPage({
          viewport: { width: 390, height: 844 },
          isMobile: true,
          hasTouch: true,
          reducedMotion: "reduce",
        });
        p.setDefaultTimeout(4000);
        await p.clock.install();
        await p.addInitScript(() => {
          window.v = [];
          document.addEventListener("securitypolicyviolation", (e) =>
            window.v.push(e.effectiveDirective),
          );
        });
        await p.goto(origin + "/?lang=" + lang + "&mode=timed&seconds=15");
        await p.focus("#capture");
        const t = await p.textContent("#word-track");
        const pos = () =>
          p.evaluate(() => document.getElementById("caret").style.transform);
        const old = await pos();
        // A one-letter opening word may already be submitted. Both live
        // highlights must be tested inside the same unfinished word.
        const pair = /\p{L}(?=\p{L})/u.exec(t);
        assert.ok(pair, "Expected two consecutive letters for the highlight check");
        const offset = pair.index + pair[0].length;
        assert(offset < 12, "The corrected prefix must include the simulated error");
        await p.keyboard.insertText(t.slice(0, offset) + "~");
        await p.clock.runFor(150);
        assert.notEqual(await pos(), old);
        const marks = await p.evaluate(() => {
          const active = document.querySelector("#word-track .word.current");
          return ["keytempo-correct", "keytempo-error"].map((key) => {
            const ranges = [...CSS.highlights.get(key)];
            return ranges.length > 0 && ranges.every((range) => active.contains(range.startContainer));
          });
        });
        assert.deepEqual(marks, [true, true]);
        await p.keyboard.press("Backspace");
        await p.keyboard.insertText(t.slice(offset, 12));
        for (const [width, height] of [
          [390, 405],
          [844, 390],
          [390, 844],
        ]) {
          await p.setViewportSize({ width, height });
          await p.clock.runFor(200);
          assert(
            await p.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth + 1,
            ),
          );
          assert.equal(await p.inputValue("#capture"), t.slice(0, 12));
        }
        await p.clock.fastForward(16000);
        await p.waitForSelector("#diagnostics svg polyline", {
          state: "attached",
        });
        assert.deepEqual(await p.evaluate(() => window.v), []);
        console.log(
          "PASS",
          engine.name(),
          lang,
          "highlights caret viewport chart CSP",
        );
        await p.close();
      }
    } finally {
      await b.close();
    }
  }
} finally {
  server.close();
}
