// Run after tools/preview.mjs. Exercise both file layouts without network access.
import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

for (const engine of [chromium, webkit]) {
  const browser = await engine.launch();
  try {
    for (const name of ["index.html", "Keytempo-Preview.html"]) {
      for (const lang of ["ar", "en"]) {
        const page = await browser.newPage();
        page.setDefaultTimeout(6000);
        const errors = [];
        page.on("pageerror", (e) => errors.push(e.message));
        await page.route(/^https?:/, (route) => {
          errors.push("Unexpected HTTP request");
          return route.abort();
        });
        const url = pathToFileURL(resolve("offline-preview", name));
        url.searchParams.set("lang", lang);
        await page.goto(url.href);
        await page.waitForSelector("body[data-phase=ready]");
        assert.equal(await page.locator("html").getAttribute("lang"), lang);
        await page.click("#open-leaders");
        await page.waitForSelector("#leaders[open]");
        assert.match(await page.textContent("#rank-note"), lang === "ar" ? /معطّلة/ : /off in this preview/);
        assert.ok(await page.locator("#rank-go").isHidden());
        assert.ok(await page.locator("#rank-refresh").isHidden());
        await page.keyboard.press("Escape");
        await page.click("#library");
        await page.waitForSelector("#passage-choice");
        assert.equal(await page.locator("#passage-choice option").count(), lang === "ar" ? 347 : 331);
        await page.click(".training-actions button");
        await page.focus("#capture");
        const first = (await page.textContent("#word-track"))[0];
        await page.keyboard.insertText(first);
        assert.equal(await page.inputValue("#capture"), first);
        await page.keyboard.press("Escape");
        await page.click('a[data-page="library"]');
        const link = page.locator("section h2 a").first();
        await link.waitFor();
        const title = await link.innerText();
        assert.ok(title);
        await link.click();
        await page.waitForSelector("#workspace:not([inert])");
        assert.equal(await page.textContent("#mode-name"), title);
        assert.deepEqual(errors, []);
        console.log(engine.name(), name, lang, "PASS");
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
}
