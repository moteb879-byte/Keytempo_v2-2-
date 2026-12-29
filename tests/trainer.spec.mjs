import { test, expect } from "./serve.mjs";
test("keyboard, mobile, language, exact passage, Zen, scores, progress and transfer", async ({
  page,
  baseURL,
}) => {
  const outside = [],
    errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (!r.url().startsWith(baseURL) && !/^(blob|data):/.test(r.url())) outside.push(r.url());
  });
  await page.goto("/");
  await expect(page).toHaveTitle(/Keytempo$/);
  const id = (k) => page.locator("#" + k);
  const guide = id("toggle-guide");
  const compact = page.viewportSize().width <= 600;
  await expect(guide).toHaveAttribute("aria-expanded", String(!compact));
  await expect(id("guide-keys")).toBeVisible({ visible: !compact });
  await expect(page.locator("#keyboard .keycap")).toHaveCount(compact ? 0 : 61);
  await expect(id("next-key")).toBeVisible();
  await guide.press("Enter");
  await expect(guide).toHaveAttribute("aria-expanded", String(compact));
  await expect(page.locator("#keyboard .keycap")).toHaveCount(61);
  await expect(page.locator("#keyboard .keycap.next")).toHaveCount(2);
  await page.reload();
  await expect(guide).toHaveAttribute("aria-expanded", String(compact));
  await expect(id("guide-keys")).toBeVisible({ visible: compact });
  await guide.press("Space");
  await expect(guide).toHaveAttribute("aria-expanded", String(!compact));
  await expect(id("next-key")).toBeVisible();
  await expect(id("word-track")).not.toBeEmpty();
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  await page.getByRole("button", { name: "العربية" }).click();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await id("library").press("Enter");
  await id("filter-query").fill("شاي الصباح");
  const text = await id("passage-preview").textContent();
  expect(text).toMatch(/^أحب/);
  await page.locator(".training-actions button").click();
  await expect(id("word-track")).toHaveText(text);
  await id("capture").focus();
  await page.keyboard.insertText(text[0]);
  await expect(page.locator("body")).toHaveClass(/zen-writing/);
  await page.keyboard.press("Escape");
  await expect(page.locator("body")).not.toHaveClass(/zen-writing/);
  await page.keyboard.insertText(text.slice(1));
  await expect(id("result-accuracy")).toBeVisible();
  await expect(id("result-accuracy")).toHaveText("١٠٠٪");
  const card = page.waitForEvent("download");
  await page.locator("[data-i18n=share]").click();
  expect((await card).suggestedFilename()).toBe("keytempo-score.png");
  await id("open-history").click();
  await expect(page.locator(".history-list li")).toHaveCount(1);
  const saved = page.waitForEvent("download");
  await page.locator("[data-i18n=exportData]").click();
  const file = await (await saved).path();
  await page.keyboard.press("Escape");
  await id("theme-select").selectOption("paper");
  await id("open-history").click();
  page.once("dialog", (d) => d.accept());
  await page.locator("#history-content input[type=file]").setInputFiles(file);
  await expect(page.locator("html")).toHaveAttribute("data-theme", "slate");
  await expect(id("notice")).not.toBeEmpty();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth),
  ).toBeTruthy();
  expect(outside).toEqual([]);
  expect(errors).toEqual([]);
});
test("timed test and local error review", async ({ page }) => {
  await page.clock.install();
  await page.goto("/?lang=en&mode=timed");
  const capture = page.locator("#capture");
  await expect(page.locator("#clock")).toHaveText("30s");
  await capture.focus();
  await page.keyboard.insertText("~");
  await page.keyboard.press("Backspace");
  const text = await page.locator("#word-track").textContent();
  await page.keyboard.insertText(text.slice(0, 25));
  await page.clock.fastForward(30100);
  await expect(page.locator("#result-wpm")).toHaveText("10");
  await expect(page.locator("#result-accuracy")).toHaveText("96%");
  await expect(page.locator("#miss-ranking li")).toHaveCount(1);
  await expect(page.locator("#result-keyboard .keycap")).toHaveCount(61);
  await expect(page.locator("#result-keyboard [data-level]")).toHaveCount(1);
  await page.locator("[data-i18n=weakDrill]").click();
  await expect(page.locator("#mode-name")).toHaveText("Targeted practice");
});
test("library deep links, article reflow, hidden slots and keyboard focus", async ({ page }, info) => {
  const size = info.project.name;
  for (const lang of ["en", "ar"]) {
    await page.goto("/" + lang + "/accuracy/");
    await expect(page.locator("[data-ad-slot]")).toBeHidden();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth),
    ).toBeTruthy();
    await page.locator(".jump-top").click();
    await expect(page.locator("#main")).toBeFocused();
    await page.goto("/" + lang + "/library/");
    const sample = page.locator("section h2 a").first();
    const title = await sample.innerText();
    await sample.click();
    // The static starter title is present while the linked passage is still loading.
    await page.locator("#workspace:not([inert])").waitFor();
    await expect(page.locator("#load-message")).toBeHidden();
    await expect(page.locator("#mode-name")).toHaveText(title);
    await page.locator("#library").press("Enter");
    await expect(page.locator("#training-dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.locator("#library")).toBeFocused();
    await expect(page.locator("#word-track")).not.toBeEmpty();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth),
    ).toBeTruthy();
    await page.screenshot({
      path: (process.env.KEYTEMPO_RESULTS || "artifacts") + "/" + lang + "-" + size + ".png",
      fullPage: true,
    });
  }
});
test("skip navigation, language state, progress and speed links", async ({ page }) => {
  const materials = [];
  page.on("request", (request) => {
    const path = new URL(request.url()).pathname;
    if (path.startsWith("/library/")) materials.push(path);
  });
  await page.goto("/ar/arabic-test/");
  await page.locator(".skip").press("Enter");
  await expect(page.locator("main")).toBeFocused();
  await page.locator('a[href*="seconds=15"]').click();
  await expect(page.locator("#clock")).toHaveText("١٥ ث");
  await expect(page.locator("[data-lang=ar]")).toHaveAttribute("aria-pressed", "true");
  expect(materials).toEqual(["/library/ar-speed.json"]);
  await page.goto("/?lang=en&mode=readyTexts");
  await expect(page.locator("#word-track")).not.toBeEmpty();
  await page.locator(".skip").press("Enter");
  await expect(page.locator("#capture")).toBeFocused();
  const text = await page.locator("#word-track").textContent();
  const supportsHighlights = await page.evaluate(() => !!(window.CSS?.highlights && window.Highlight));
  if (supportsHighlights) await expect(page.locator("#word-track .word > span")).toHaveCount(0);
  await page.keyboard.type(text.slice(0, 3));
  await expect(page.locator("#passage-progress")).toHaveJSProperty("value", 3);
  await page.keyboard.press("Escape");
  await page.locator("#quick-test").click();
  await expect(page.locator("#passage-progress")).toBeHidden();
  await expect(page.locator("body")).toHaveAttribute("data-phase", "ready");
  expect(materials).toEqual(["/library/ar-speed.json", "/library/en-speed.json"]);
  await page.goto("/?lang=ar&mode=row&row=home");
  await expect(page.locator("#workspace:not([inert]) #word-track")).not.toBeEmpty();
  expect(materials).toEqual(["/library/ar-speed.json", "/library/en-speed.json"]);
});

test("mobile-friendly Arabic number race, local ranking, friend pace and exact replay", async ({
  page,
  baseURL,
}) => {
  const errors = [],
    remote = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (!r.url().startsWith(baseURL)) remote.push(r.url());
  });
  const start = new Date("2026-06-15T12:00:00Z");
  await page.clock.install({ time: start });
  await page.goto("/?lang=ar");
  await page.locator("#open-race").click();
  await page.locator('[data-topic="N"]').click();
  await page.locator('[data-seconds="10"]').click();
  const preview = await page.locator("#race-sample").textContent();
  await page.locator("#race-start").click();
  const text = await page.locator("#word-track").textContent();
  expect(text.startsWith(preview)).toBeTruthy();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.locator("#word-track")).toHaveAttribute("dir", "ltr");
  await expect(page.locator("#clock")).toHaveText("١٠ ث");
  await page.clock.fastForward(12000);
  await expect(page.locator("body")).toHaveAttribute("data-phase", "ready");
  await page.locator("#capture").focus();
  const typed = text.slice(0, 20).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[+d]);
  // Isolate the measured interval from time spent waiting for browser commands.
  await page.clock.pauseAt(new Date(start.getTime() + 120000));
  await page.keyboard.insertText(typed);
  await page.clock.fastForward(5000);
  await expect(page.locator("#time-progress")).toBeVisible();
  const progress = await page.locator("#time-progress").evaluate((p) => p.value);
  expect(progress).toBeGreaterThanOrEqual(4.9);
  expect(progress).toBeLessThan(6);
  await page.clock.fastForward(5200);
  await page.clock.resume();
  await expect(page.locator("#result-wpm")).toHaveText("٢٤");
  await expect(page.locator("#result-accuracy")).toHaveText("١٠٠٪");
  await page.locator("[data-i18n=challengeFriend]").click();
  const invite = await page.locator("#invite-text").inputValue();
  expect(invite).toMatch(/^AN1-10-\d{4}-24$/);
  await page.locator("#race-outcome [data-i18n=raceBoard]").click();
  await expect(page.locator("#race-ranks .podium li")).toHaveCount(1);
  await page.locator("#race-ranks [data-i18n=lastMonth]").click();
  await expect(page.locator("#race-ranks .podium strong")).toHaveText("٢٤");
  await page.locator('#race-dialog button[data-level="3"]').click();
  await expect(page.locator("#race-ranks .rank-empty")).toBeVisible();
  await page.locator("#race-enter").click();
  await page.locator("#join-input").fill(invite);
  await page.locator("#join-form button").click();
  await expect(page.locator("#word-track")).toHaveText(text);
  await expect(page.locator("#passage-info")).toContainText("٢٤");
  await page.locator("#capture").focus();
  await page.keyboard.insertText(text.slice(0, 25));
  await page.clock.fastForward(10200);
  await expect(page.locator("#race-outcome strong")).toContainText("تجاوزت");
  await page.locator("#open-history").click();
  await expect(page.locator(".history-ranks .podium li")).toHaveCount(2);
  await page.locator(".history-ranks .rank-1 button").click();
  await expect(page.locator("#passage-info")).toContainText("٣٠");
  await expect(page.locator("#word-track")).toHaveText(text);
  expect(errors).toEqual([]);
  expect(remote).toEqual([]);
});

test("challenge link, invalid invitation, code keyboard and resuming normal practice", async ({ page }) => {
  await page.goto("/#challenge=AC3-60-2042-35");
  await expect(page.locator("html")).toHaveAttribute("lang", "ar");
  await expect(page.locator("#capture")).toHaveAttribute("dir", "ltr");
  if (page.viewportSize().width <= 600) await page.locator("#toggle-guide").click();
  await expect(page.locator("#keyboard [data-code=KeyQ]")).toHaveText(/q/i);
  const prompt = await page.locator("#word-track").textContent();
  await page.locator("#open-race").click();
  await page.locator("#race-enter").click();
  await page.locator("#join-input").fill("AC4-60-2042");
  await page.locator("#join-input").press("Enter");
  await expect(page.locator("#join-error")).not.toBeEmpty();
  await page.keyboard.press("Escape");
  await expect(page.locator("#open-race")).toBeFocused();
  await expect(page.locator("#word-track")).toHaveText(prompt);
  await page.locator("#quick-test").click();
  await expect(page.locator("#capture")).toHaveAttribute("dir", "rtl");
  await expect(page.locator("#keyboard [data-code=KeyQ]")).toHaveText("ض");
  await expect(page.locator("#copy-race")).toBeHidden();
  await page.locator("#open-race").click();
  await page.locator("#race-enter").click();
  await page.locator("#join-input").fill("https://keytempo.example/#challenge=ES2-30-0428");
  await page.locator("#join-form button").click();
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  await expect(page.locator("#mode-name")).toHaveText(/Spelling.*Medium/);
  await expect(page.locator("#clock")).toHaveText("30s");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBeTruthy();
});

test("quick timer, Arabic search, clear and passage navigation", async ({ page }) => {
  await page.goto("/?lang=ar&mode=timed&seconds=600");
  await expect(page.locator("#clock")).toHaveText("١٠:٠٠");
  await page.goto("/?lang=ar&mode=timed&seconds=15");
  const text = page.locator("#word-track");
  const duration = page.locator("#quick-duration");
  await expect(duration).toBeVisible();
  const prompt = await text.textContent();
  await duration.locator('button[value="300"]').click();
  await expect(page.locator("#clock")).toHaveText("٥:٠٠");
  await expect(text).toHaveText(prompt);
  await expect(page.locator("#capture")).toBeFocused();
  await page.reload();
  await expect(page.locator("#clock")).toHaveText("٥:٠٠");
  await page.locator("#library").click();
  await expect(page.locator("#training-dialog-title")).toHaveText("مكتبة النصوص");
  await expect(page.locator("#opt-format")).toHaveCount(0);
  if (page.viewportSize().width < 580) {
    await expect(page.locator("#filter-category")).toBeHidden();
    await expect(page.locator("#passage-preview")).toBeInViewport();
    await page.locator(".filter-panel summary").click();
  }
  await page.locator("#filter-category").selectOption("science");
  await expect(page.locator(".filter-panel summary")).toContainText("١");
  await page.locator("#clear-filters").click();
  await page.locator("#filter-query").fill("شاي الصباح");
  await expect(page.locator("#passage-preview")).toHaveText(/^أحب/);
  await page.locator("#filter-query").fill("nothing0000");
  await expect(page.locator("#next-passage")).toBeDisabled();
  await expect(page.locator(".training-actions button")).toBeDisabled();
  await page.locator("#clear-filters").click();
  await expect(page.locator("#filter-query")).toBeFocused();
  await page.locator("#next-passage").click();
  await page.locator("#previous-passage").click();
  await expect(page.locator("#passage-preview")).toHaveText(/^أحب/);
  await page.locator(".training-actions button").click();
  await expect(duration).toBeHidden();
  await expect(text).toHaveText(/^أحب/);
});

test("ranked restart retains opt-in, starts a new attempt and exits on practice", async ({page})=>{
  const calls=[];
  await page.route("https://*.supabase.co/**", async route=>{
    const {op}=route.request().postDataJSON();
    calls.push(op);
    await route.fulfill({json: op==="start"?true:op==="finish"?[{mine:true,rank:1,tag:1,wpm:3,accuracy:100}]:[],headers:{"access-control-allow-origin":"*"}});
  });
  await page.clock.install();
  await page.goto("/?lang=ar");
  await page.click("#open-leaders");
  await page.click("#rank-go");
  await expect(page.locator("#mode-name")).toHaveText("الصدارة");
  const text=await page.locator("#word-track").textContent();
  await page.focus("#capture");
  await page.keyboard.insertText(text[0]);
  await expect.poll(()=>calls.filter(x=>x==="start").length).toBe(1);
  await page.clock.fastForward(5000);
  await page.click("#restart");
  await expect(page.locator("#mode-name")).toHaveText("الصدارة");
  await page.focus("#capture");
  for(const c of text.slice(0,15))await page.keyboard.insertText(c);
  await page.clock.fastForward(4100);
  await expect.poll(()=>calls.filter(x=>x==="start").length).toBe(2);
  await page.clock.fastForward(56500);
  await expect(page.locator(".rank-status")).toContainText("مركزك");
  await page.clock.fastForward(2000);
  expect(calls.filter(x => x === "finish")).toHaveLength(1);
  await page.click("#try-again");
  await expect(page.locator("#mode-name")).toHaveText("الصدارة");
  await page.click("#quick-test");
  await expect(page.locator("#quick-test")).toHaveAttribute("aria-pressed","true");
  await page.focus("#capture");
  await page.keyboard.insertText("a");
  expect(calls.filter(x=>x==="start")).toHaveLength(2);
});

test("a late daily catalog cannot replace an already loaded speed test",async({page})=>{
  await page.goto("/?lang=en&mode=timed");
  await expect(page.locator("#quick-test")).toHaveAttribute("aria-pressed","true");
  let release;
  const held=new Promise(resolve=>{release=resolve});
  await page.route("**/library/en.json",async route=>{await held;await route.continue()});
  const requested=page.waitForRequest("**/library/en.json");
  await page.click("#daily");
  await requested;
  const loaded=page.waitForResponse("**/library/en.json");
  await page.click("#quick-test");
  const loading=await page.locator("#load-message").isVisible();
  release();
  await (await loaded).finished();
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true)))));
  await expect(page.locator("#quick-test")).toHaveAttribute("aria-pressed","true",{timeout:1200});
  expect(loading).toBe(false);
});

test("Arabic startup never paints the English trainer while scripts are delayed",async({page})=>{
  let release;
  const held=new Promise(resolve=>{release=resolve});
  await page.route("**/script.js",async route=>{await held;await route.continue()});
  await page.goto("/?lang=ar",{waitUntil:"commit"});
  await page.locator("#page-heading").waitFor({state:"attached"});
  const english=await page.locator("#page-heading").isVisible() && await page.locator("#page-heading").textContent()==="Typing studio";
  release();
  await expect(page.locator("#workspace")).not.toHaveAttribute("inert","");
  await expect(page.locator("html")).toHaveAttribute("dir","rtl");
  await expect(page.locator("#page-heading")).toBeVisible();
  expect(english).toBe(false);
});

test("leaderboard code loads only on demand and recovers from a failed download", async({page})=>{
  let downloads=0;
  await page.route("**/leaders.js",route=>++downloads===1?route.abort():route.continue());
  await page.route("https://*.supabase.co/**",route=>route.fulfill({json:[],headers:{"access-control-allow-origin":"*"}}));
  await page.goto("/");
  await expect(page.locator("#workspace:not([inert])")).toBeVisible();
  expect(downloads).toBe(0);
  await page.click("#open-leaders");
  await expect(page.locator("#retry")).toBeVisible();
  await page.click("#retry");
  await expect(page.locator("#rank-note")).toContainText("No scores");
  await page.click("#rank-close");
  await page.click("#open-leaders");
  await expect(page.locator("#rank-note")).toContainText("No scores");
  expect(downloads).toBe(2);
});

test("slow startup preserves the localized nodes and saved theme until restart", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("keytempo.settings.v2", JSON.stringify({ theme: "paper" }));
  });
  for (const lang of ["ar", "en"]) {
    let release;
    const held = new Promise((resolve) => { release = resolve; });
    await page.route("**/script.js", async (route) => {
      await held;
      await route.continue();
    }, { times: 1 });
    await page.goto("/?lang=" + lang, { waitUntil: "commit" });
    const track = page.locator("#word-track");
    try {
      await expect(page.locator("body.starter-visible")).toBeVisible();
      await expect(page.locator("#workspace")).toHaveAttribute("inert", "");
      await expect(page.locator("html")).toHaveAttribute("data-theme", "paper");
      await expect(track).toHaveAttribute("lang", lang);
      await track.evaluate((el) => { window.starterNodes = [...el.children]; });
    } finally {
      release();
    }
    await expect(page.locator("body")).toHaveAttribute("data-phase", "ready");
    expect(await track.evaluate((el) =>
      window.starterNodes.length > 0 && window.starterNodes.every((w, i) => el.children[i] === w),
    )).toBe(true);
    await page.click("#restart");
    expect(await track.evaluate(() => window.starterNodes.every((w) => !w.isConnected))).toBe(true);
  }
});

test("startup accepts the first keystroke and respects an explicit focus choice", async ({ page }) => {
  await page.goto("/?lang=en");
  const desktop = await page.evaluate(() => matchMedia("(pointer: fine)").matches);
  if (desktop) await expect(page.locator("#capture")).toBeFocused();
  await page.evaluate(() => document.activeElement.blur());
  await page.keyboard.press("a");
  await expect(page.locator("#capture")).toHaveValue("a");
  await page.addInitScript(() => {
    const observer = new MutationObserver(() => {
      if (document.body?.dataset.phase === "ready") {
        observer.disconnect();
        document.getElementById("library").focus();
      }
    });
    observer.observe(document, { subtree: true, attributes: true, attributeFilter: ["data-phase"] });
  });
  await page.goto("/?lang=ar");
  await page.evaluate(() => new Promise((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve, 0)))));
  await expect(page.locator("#library")).toBeFocused();
});

test("ranked insertFromPaste without a clipboard event restores typing and excludes the score", async ({ page }) => {
  const calls = [];
  await page.route("https://*.supabase.co/**", async (route) => {
    const { op } = route.request().postDataJSON();
    calls.push(op);
    await route.fulfill({
      json: op === "start" ? true : [],
      headers: { "access-control-allow-origin": "*" },
    });
  });
  await page.clock.install();
  await page.goto("/?lang=en");
  await page.click("#open-leaders");
  await page.click("#rank-go");
  await expect(page.locator("#mode-name")).toHaveText("Leaders");
  const typed = (await page.textContent("#word-track")).slice(0, 15);
  const capture = page.locator("#capture");
  await capture.focus();
  for (const c of typed) await page.keyboard.insertText(c);
  await expect.poll(() => calls.slice()).toEqual(["board", "start"]);
  await capture.evaluate((field) => {
    const data = "private draft";
    const init = { data, inputType: "insertFromPaste", bubbles: true };
    field.dispatchEvent(new InputEvent("beforeinput", { ...init, cancelable: true }));
    field.value += data;
    field.dispatchEvent(new InputEvent("input", init));
  });
  await expect(page.locator("#training-form textarea")).toHaveValue("private draft");
  await expect(capture).toHaveValue(typed);
  await page.keyboard.press("Escape");
  await page.clock.fastForward(61000);
  await expect(page.locator(".rank-status")).toContainText("Unranked");
  expect(calls).toEqual(["board", "start"]);
});

test("modifier labels retain contrast on the paper keyboard", async ({ page }) => {
  await page.goto("/?lang=en");
  await page.selectOption("#theme-select", "paper");
  if ((await page.getAttribute("#toggle-guide", "aria-expanded")) === "false")
    await page.click("#toggle-guide");
  const key = page.locator("#keyboard .keycap.mod:not(.next)").first();
  await expect(key).toBeVisible();
  const ratio = await key.evaluate((element) => {
    function luminance(rgb) {
      const [r, g, b] = rgb.match(/[\d.]+/g).map((value) => {
        const c = Number(value) / 255;
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    }
    const style = getComputedStyle(element);
    const a = luminance(style.color);
    const b = luminance(style.backgroundColor);
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  });
  expect(ratio).toBeGreaterThanOrEqual(4.5);
});

test("lesson survives reload, active mode follows practice and Zen respects timer choice", async ({ page }) => {
  await page.goto("/?lang=en&mode=row&row=home");
  const mode = page.locator("#mode-name");
  await expect(mode).toHaveText("Keyboard rows");
  await page.reload();
  await expect(mode).toHaveText("Keyboard rows");
  await page.click("#quick-test");
  await expect(page.locator("#quick-test")).toHaveAttribute("aria-pressed", "true");
  expect(new URL(page.url()).searchParams.has("mode")).toBe(false);
  await page.focus("#capture");
  await page.keyboard.insertText("a");
  await expect(page.locator("body")).toHaveClass(/zen-writing/);
  await expect(page.locator(".timer")).toHaveCSS("opacity", "1");
  const hint = page.locator(".zen-hint");
  await expect(hint).toBeVisible();
  await page.locator("#capture").dispatchEvent("mousemove", { movementX: 0, movementY: 0 });
  await expect(hint).toBeVisible();
  await page.mouse.move(20, 20);
  await page.mouse.move(60, 60);
  await expect(hint).toBeHidden();
  await page.keyboard.insertText("a");
  await expect(hint).toBeVisible();
  await page.keyboard.press("Escape");
  await page.click("#help");
  await page.uncheck("#keep-clock");
  await page.keyboard.press("Escape");
  await page.focus("#capture");
  await page.keyboard.insertText("b");
  await expect(page.locator(".timer")).toHaveCSS("opacity", "0");
  await page.keyboard.press("Escape");
  await page.click("#open-training");
  await page.selectOption("#opt-format", "count");
  await page.selectOption("#opt-countChoice", "50");
  await page.click(".training-actions button");
  await expect(page.locator("#description")).toContainText("50 words");
});

test("custom text keeps its reading order across interface switches and mixed runs", async ({ page }) => {
  await page.goto("/?lang=en");
  for (const [text, lang, dir, signs] of [
    ["A quick test of privacy.", "ar", "ltr", [1, 1, 1, 1]],
    ["هذا نص خاص", "en", "rtl", [-1, -1]],
    ["Hi بيت نور OK", "ar", "ltr", [1, -1, 1]],
    ["هنا one two فقط", "en", "rtl", [-1, 1, -1]],
  ]) {
    await page.click("#open-training");
    await page.selectOption("#opt-format", "custom");
    await page.fill("#training-form textarea", text);
    await page.click(".training-actions button");
    await page.click('[data-lang="' + lang + '"]');
    await expect(page.locator("html")).toHaveAttribute("lang", lang);
    const track = page.locator("#word-track");
    await expect(track).toHaveText(text);
    const positions = await track.locator(".word").evaluateAll((words) =>
      words.map((word) => {
        const rect = word.getBoundingClientRect();
        return { x: rect.left, y: rect.top };
      }),
    );
    for (let i = 1; i < positions.length; i++) {
      if (positions[i].y === positions[i - 1].y)
        expect(Math.sign(positions[i].x - positions[i - 1].x)).toBe(signs[i - 1]);
    }
    await expect(track).toHaveAttribute("dir", dir);
    const input = page.locator("#capture");
    await expect(input).toHaveAttribute("dir", dir);
    await input.focus();
    await page.keyboard.insertText("~");
    await page.keyboard.press("Backspace");
    await page.keyboard.insertText(text.slice(0, 2));
    await expect(input).toHaveValue(text.slice(0, 2));
    await page.keyboard.insertText(text.slice(2));
    await expect(page.locator("#result-incorrect")).toHaveText(lang === "ar" ? "١" : "1");
    await page.waitForFunction(() => JSON.parse(localStorage.getItem("keytempo.history.v3") || "[]").length > 0);
    expect(await page.evaluate((sample) => !JSON.stringify(localStorage).includes(sample), text)).toBe(true);
  }
});

test("poetry filter, sources and complete bilingual typing", async ({ page }) => {
  for (const lang of ["ar", "en"]) {
    for (let i = 0; i < 3; i++) {
      await page.goto("/?lang=" + lang);
      await page.locator("#library").click();
      const category = page.locator("#filter-category");
      await category.waitFor({ state: "attached" });
      if (!(await category.isVisible())) await page.locator(".filter-panel summary").click();
      await category.selectOption("poetry");
      await expect(page.locator("#passage-choice option")).toHaveCount(3);
      await page.locator("#passage-choice").selectOption({ index: i });
      await expect(page.locator(".poem-credit")).toContainText(lang === "ar" ? "CC BY-SA 4.0" : "Public domain");
      const poem = await page.locator("#passage-preview").textContent();
      await page.locator(".training-actions button").click();
      await page.locator("#capture").focus();
      await page.keyboard.insertText(poem);
      await expect(page.locator("#result-accuracy")).toHaveText(lang === "ar" ? "١٠٠٪" : "100%");
    }
  }
});

test("Mutanabbi accepts both ASCII stops across edits and distinguishes similar marks", async ({ page }) => {
  for (const mark of [".", "\u06D4", "\u066B"]) {
    await page.goto("/?lang=ar&mode=readyTexts&id=ar-poem-mutanabbi");
    await expect(page.locator("#mode-name")).toContainText("المتنبي");
    const text = await page.locator("#word-track").textContent();
    expect(text.length).toBe(118);
    expect([...text.matchAll(/\p{P}/gu)].map(([c]) => c.codePointAt(0))).toEqual([1548, 46, 1548, 46]);
    await page.locator("#capture").focus();
    await page.keyboard.insertText(text.slice(0, 60));
    await page.keyboard.insertText(".");
    await page.keyboard.insertText(text.slice(61, -1));
    await expect(page.locator("body")).toHaveAttribute("data-phase", "running");
    await page.keyboard.insertText(mark);
    await expect(page.locator("#result-correct")).toHaveText(mark === "." ? "١١٨" : "١١٧");
    await expect(page.locator("#result-incorrect")).toHaveText(mark === "." ? "٠" : "١");
    await expect(page.locator("#result-accuracy")).toHaveText(mark === "." ? "١٠٠٪" : "٩٩٪");
    if (mark !== ".") await expect(page.locator("#miss-ranking")).toContainText(".");
  }
});
