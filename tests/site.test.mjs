import { test } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { siteUrl, adsEnabled } from "../site.config.mjs";
import { mountAd } from "../content/advertising.mjs";
const read = (path) => readFileSync("dist/" + path, "utf8");
const local = (url) => url.slice(siteUrl.length);
test("sitemap, unique metadata, paired locales, crawlable links and articles", () => {
  const xml = new JSDOM(read("sitemap.xml"), { contentType: "application/xml" }).window.document;
  const urls = [...xml.querySelectorAll("loc")].map((n) => n.textContent);
  assert.equal(new Set(urls).size, 33);
  assert.ok(read("robots.txt").includes(siteUrl + "sitemap.xml"));
  const titles = new Set(),
    descriptions = new Set(),
    links = new Map();
  const alternates = new Map();
  let articles = 0;
  for (const url of urls) {
    assert.ok(url.startsWith(siteUrl));
    const path = local(url);
    const dom = new JSDOM(read(path + "index.html"), { url });
    const d = dom.window.document;
    const lang = path.startsWith("ar/") ? "ar" : "en";
    assert.equal(d.documentElement.lang, lang);
    assert.equal(d.documentElement.dir, lang === "ar" ? "rtl" : "ltr");
    assert.equal(d.querySelector('meta[name="robots" i][content*="noindex" i]'), null);
    assert.equal(d.querySelectorAll("main h1").length, 1);
    assert.ok(d.querySelector("main h2"));
    const desc = d.querySelector("meta[name=description]").content;
    assert.ok(desc && !descriptions.has(desc));
    descriptions.add(desc);
    assert.ok(d.title && !titles.has(d.title));
    titles.add(d.title);
    assert.equal(d.querySelector("link[rel=canonical]").href, url);
    assert.equal(d.querySelector('meta[property="og:url"]').content, url);
    assert.equal(d.querySelector('meta[property="og:title"]').content, d.title);
    assert.equal(d.querySelector('meta[name="twitter:description"]').content, desc);
    assert.ok(existsSync("dist/" + local(d.querySelector('meta[property="og:image"]').content)));
    const structured = JSON.parse(d.querySelector('script[type="application/ld+json"]').textContent);
    assert.equal(structured.url, url);
    assert.equal(structured.inLanguage, lang);
    assert.equal(structured.description, desc);
    if (path) {
      const pair = [...d.querySelectorAll("link[hreflang]")].map((a) => a.href);
      assert.equal(pair.length, 2);
      assert.ok(pair.includes(url));
      alternates.set(url, pair);
      assert.equal(d.querySelectorAll("script[src]").length, 0);
    }
    if (structured["@type"] === "Article") {
      articles++;
      assert.ok(
        [...d.querySelectorAll("section p")]
          .map((p) => p.textContent)
          .join(" ")
          .split(/\s+/).length >= 200,
      );
      assert.ok(d.querySelector("article [data-ad-slot]").hidden);
    } else assert.equal(d.querySelector("[data-ad-slot]"), null);
    const targets = [...d.links]
      .map((a) => {
        const link = new URL(a.href);
        if (link.hash) assert.ok(d.getElementById(link.hash.slice(1)), link.hash);
        link.hash = "";
        link.search = "";
        return link.href;
      })
      .filter((h) => h.startsWith(siteUrl));
    for (const href of targets) assert.ok(urls.includes(href), href);
    links.set(url, targets);
    dom.window.close();
  }
  for (const [url, pair] of alternates)
    for (const target of pair) assert.ok(alternates.get(target).includes(url));
  assert.equal(articles, 8);
  const visited = new Set([siteUrl]);
  for (const page of visited) for (const href of links.get(page)) visited.add(href);
  assert.equal(visited.size, 33);
});
test("advertising disabled and isolated, explicit test consent can be withdrawn", () => {
  assert.equal(adsEnabled, false);
  const d = new JSDOM(read("ar/accuracy/index.html")).window.document;
  const slot = d.querySelector("[data-ad-slot]");
  let enabled = false,
    onChange,
    requests = 0;
  const consent = { granted: () => enabled, subscribe: (fn) => (onChange = fn) };
  const adapter = (node) => {
    requests++;
    node.textContent = "synthetic";
  };
  mountAd(slot, { enabled: adsEnabled, consent, adapter });
  assert.equal(requests, 0);
  mountAd(slot, { enabled: true, consent, adapter });
  assert.equal(requests, 0);
  enabled = true;
  onChange();
  assert.equal(requests, 1);
  enabled = false;
  onChange();
  assert.ok(slot.hidden && !slot.textContent);
  assert.ok(
    !/google-analytics|googlesyndication|doubleclick|ca-pub-|gtag\(/i.test(
      read("index.html") + read("script.js"),
    ),
  );
});
test("article slot refuses running sessions, duplicates and late callbacks", () => {
  const d = new JSDOM(read("en/accuracy/index.html")).window.document;
  const slot = d.querySelector("[data-ad-slot]");
  let calls = 0,
    releases = 0,
    callback,
    granted;
  const consent = {
    granted: () => granted,
    subscribe(fn) {
      callback = fn;
    },
  };
  const adapter = () => {
    calls++;
    return () => releases++;
  };
  const stop = mountAd(slot, { enabled: true, consent, adapter });
  granted = true;
  for (const markup of [
    '<input id="capture">',
    '<div class="zen-writing"></div>',
    '<div data-phase="running"></div>',
  ]) {
    d.body.insertAdjacentHTML("beforeend", markup);
    callback();
    assert.ok(slot.hidden);
    d.body.lastElementChild.remove();
  }
  assert.equal(calls, 0);
  callback();
  callback();
  assert.equal(calls, 1);
  granted = false;
  callback();
  assert.equal(releases, 1);
  stop();
  granted = true;
  callback();
  assert.ok(slot.hidden);
  assert.equal(calls, 1);
});

test("bilingual privacy explains ranking, retention, deletion and downloads", () => {
  for (const lang of ["ar", "en"]) {
    const doc = new JSDOM(read(lang + "/privacy/index.html")).window.document;
    const body = doc.body.textContent;
    for (const phrase of ["Supabase", "Vercel", "JSON", "localStorage", "2026",
      ...(lang === "ar" ? ["مسح السجل", "معرّفاً عشوائياً", "ملف المتصفح"] :
        ["Clear history", "random ID", "browser profile"])]) assert.ok(body.includes(phrase), phrase);
    assert.ok(read("index.html").includes('data-page="privacy"'));
  }
});

test("source, templates and every built document have consistent references and structure", () => {
  const pages = readdirSync("dist", { recursive: true }).filter((f) => f.endsWith(".html"));
  assert.ok(pages.includes("404.html"));
  for (const path of [...pages, null]) {
    const dom = new JSDOM(path ? read(path) : readFileSync("index.html", "utf8"));
    const d = dom.window.document;
    assert.equal(d.doctype.name, "html");
    assert.equal(d.querySelectorAll("main").length, 1);
    assert.equal(d.querySelectorAll("h1").length, 1);
    let previous = 0;
    for (const h of d.querySelectorAll("h1,h2,h3,h4,h5,h6")) {
      const level = Number(h.tagName[1]);
      assert.ok(level <= previous + 1, path + " " + h.outerHTML);
      previous = level;
    }
    const roots = [d, ...Array.from(d.querySelectorAll("template"), (t) => t.content)];
    const all = (selector) => roots.flatMap((root) => [...root.querySelectorAll(selector)]);
    const ids = all("[id]").map((el) => el.id);
    assert.equal(ids.length, new Set(ids).size, path);
    for (const attr of ["aria-labelledby", "aria-describedby", "for", "form"]) {
      for (const el of all("[" + attr + "]"))
        for (const id of el.getAttribute(attr).split(" ")) assert.ok(ids.includes(id), path + " " + id);
    }
    for (const el of all("input,select,textarea"))
      assert.ok(el.labels.length || el.hasAttribute("aria-label") || el.hasAttribute("aria-labelledby"), el.id);
    for (const el of all("script[src],link[rel=stylesheet]")) {
      const file = el.getAttribute("src") || el.getAttribute("href");
      const target = new URL(file, new URL((path || "").replaceAll("\\", "/"), siteUrl));
      assert.ok(existsSync((path ? "dist/" : "") + local(target.href)), file);
    }
    if (path === "index.html") {
      const scripts = all("script[src]");
      assert.deepEqual(scripts.map((el) => el.getAttribute("src")), ["core.js", "script.js"]);
      assert.ok(scripts.every((el) => el.defer));
      assert.equal(all("noscript").length, 1);
      assert.ok(d.querySelector('noscript [lang="ar"][dir="rtl"]'));
    }
    dom.window.close();
  }
});
