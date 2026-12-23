import { minify } from "terser";
import Tempo from "../core.js";
import { headers } from "./headers.mjs";
import { renderReader } from "./reader.mjs";
import { readdirSync, readFileSync, writeFileSync, copyFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { adsEnabled, repository, siteUrl } from "../site.config.mjs";
const read = (path) => readFileSync(path, "utf8");
const site = new URL(siteUrl);
if (
  site.protocol !== "https:" ||
  site.search ||
  site.hash ||
  site.username ||
  site.password ||
  !site.href.endsWith("/")
)
  throw Error("Use an HTTPS base URL ending with /");
if (
  process.argv.includes("--production") &&
  (!process.env.SITE_URL ||
    /(?:^|\.)(?:test|example|invalid|localhost|github\.io)$/.test(site.hostname) ||
    site.port ||
    !/^([a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/.test(site.hostname) ||
    /(^|\.)example\.(com|org|net)$/.test(site.hostname) ||
    site.pathname !== "/")
)
  throw Error("Provide the approved independent HTTPS origin in SITE_URL before a production build");
if (adsEnabled) throw Error("Configure an approved provider and consent adapter first");
const url = (path) => new URL(path, site).href;
const html = (str) =>
  str.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const generated = new Set();
const write = (path, body) => {
  generated.add(path);
  mkdirSync(dirname("dist/" + path), { recursive: true });
  writeFileSync("dist/" + path, body + "\n");
};
const pages = JSON.parse(read("content/pages.json"));

const urls = [];
// The two starting prompts are generated from the canonical rows, never a duplicate source.
const starters = Object.fromEntries(
  ["en", "ar"].map((lang) => {
    const [row] = JSON.parse(read("library/" + lang + ".json"));
    if (row.id !== lang + "-market") throw Error("Review the default passage");
    return [lang, row];
  }),
);
// Ship the default layout with the page. The trainer binds these same nodes on startup.
const starter = starters.en;
const initialWords = starter.text
  .split(" ")
  .map(
    (word, index) =>
      '<span dir="auto" class="word' +
      (word.length > 12 ? " long-token" : "") +
      (index === 0 ? " current" : "") +
      '">' +
      html(word) +
      "</span>",
  )
  .join(" ");
const details =
  starter.difficulty[0].toUpperCase() + starter.difficulty.slice(1) + " · " + starter.wordCount + " words";
const index = read("index.html")
  .replace(/<!--[\s\S]*?-->/g, "")
  .replace(/^[ \t]+/gm, "")
  .replace(
    '<strong id="mode-name"></strong>',
    () => '<strong id="mode-name">' + html(starter.title) + "</strong>",
  )
  .replace(
    '<span id="passage-info" hidden></span>',
    () => '<span id="passage-info">' + html(details) + "</span>",
  )
  .replace(
    '<kbd id="next-key">—</kbd>',
    () => '<kbd id="next-key">' + html(starter.text[0].toUpperCase()) + "</kbd>",
  )
  .replace('data-i18n="nextText" hidden></button>', 'data-i18n="nextText">Next text</button>')
  .replace(
    'id="word-track" class="word-track instant passage"></div>',
    () => 'id="word-track" class="word-track instant passage" lang="en">' + initialWords + "</div>",
  )
  .replace(
    "</head>",
    () =>
      '<script type="application/json" id="starter-passages">' +
      JSON.stringify(starters).replaceAll("<", "\\u003c") +
      "</script>\n  </head>",
  );
const brand = index.match(/<div class="brand"[^>]*>([\s\S]+?)<\/div>/)[1];
const icon = index.match(/<link\s+rel="icon"[^>]+>/)[0];

function meta(path, title, description, lang, slug, article = false) {
  urls.push(url(path));
  const data = {
    "@context": "https://schema.org",
    "@type": article ? "Article" : "WebPage",
    name: title,
    description,
    inLanguage: lang,
    url: url(path),
  };
  if (article) {
    data.headline = pages[lang][slug].title;
    data.image = url("share.png");
    data.mainEntityOfPage = url(path);
  }
  if (slug === "library" || slug === "articles") data["@type"] = "CollectionPage";
  if (slug === "contact") data["@type"] = "ContactPage";
  if (slug === "about") data["@type"] = "AboutPage";
  const alternates = slug
    ? ["ar", "en"]
        .map((l) => '<link rel="alternate" hreflang="' + l + '" href="' + url(l + "/" + slug + "/") + '">')
        .join("\n")
    : "";
  return `<title>${html(title)}</title>
<meta name="description" content="${html(description)}">
<link rel="canonical" href="${url(path)}">
${alternates}
<meta property="og:type" content="${article ? "article" : "website"}">
<meta property="og:url" content="${url(path)}">
<meta property="og:site_name" content="Keytempo">
<meta property="og:title" content="${html(title)}">
<meta property="og:description" content="${html(description)}">
<meta property="og:image" content="${url("share.png")}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${html(title)}">
<meta name="twitter:description" content="${html(description)}">
<meta name="twitter:image" content="${url("share.png")}">
<script type="application/ld+json">${JSON.stringify(data).replaceAll("<", "\\u003c")}</script>`;
}
write(
  "index.html",
  index.replace(
    /<meta\s+name="description"[^>]+>\s*<title>.*?<\/title>/,
    meta(
      "",
      "Typing practice and speed test | Keytempo",
      "Practice typing in English or Arabic. Choose a passage, test your speed, check accuracy and work on missed keys without an account.",
      "en",
    ),
  ),
);
for (const lang of ["en", "ar"]) {
  const local = pages[lang];
  const rows = JSON.parse(read("library/" + lang + ".json"));
  const pool = Tempo.speedPool(rows);
  if (!Tempo.validSpeedPool(pool)) throw Error("Incomplete speed test material for " + lang);
  write("library/" + lang + "-speed.json", JSON.stringify(pool));
  for (const slug of Object.keys(local)) {
    if (!/^[a-z-]+$/.test(slug) || !pages.en[slug] || !pages.ar[slug])
      throw Error("Invalid or untranslated slug");
    write(
      lang + "/" + slug + "/index.html",
      renderReader({ lang, slug, local, rows, brand, icon, html, meta, repository }),
    );
  }
}
write(
  "sitemap.xml",
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map((u) => "<url><loc>" + html(u) + "</loc></url>").join("\n") +
    "\n</urlset>",
);
write("robots.txt", "User-agent: *\nAllow: /\nSitemap: " + url("sitemap.xml"));
mkdirSync("dist/library", { recursive: true });
for (const file of [
  "style.css",
  "reader.css",
  "core.js",
  "script.js",
  "settings.js",
  "leaders.js",
  "share.png",
  "manifest.webmanifest",
  "icon-192.png",
  "icon-512.png",
  "library/en.json",
  "library/ar.json",
])
  if (file.endsWith(".json")) write(file, JSON.stringify(JSON.parse(read(file))));
  else if (file.endsWith(".css")) {
    const css = read(file)
      .replace(/\/\*[\s\S]*?\*\//g, " ")
      .replace(/\s*\n\s*/g, " ")
      .replace(/\s*([{};,])\s*/g, "$1")
      .replace(/([;{][\w-]+:) +/g, "$1")
      .replace(/;}/g, "}");
    write(file, css);
  } else if (file.endsWith(".js")) {
    // Only compress production assets. Keep the original sources readable for local review.
    const { code } = await minify(read(file), {
      ecma: 2020,
      compress: { passes: 2 },
      mangle: true,
    });
    if (!code) throw Error("Empty script in build: " + file);
    write(file, code);
  } else {
    generated.add(file);
    copyFileSync(file, "dist/" + file);
  }
write(
  "_headers",
  "/*\n" +
    Object.entries(headers)
      .map(([name, value]) => "  " + name + ": " + value)
      .join("\n"),
);
write(
  "404.html",
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Page not found | Keytempo</title><link rel="stylesheet" href="${site.pathname}reader.css"></head><body class="reader"><main><h1>404 · Keytempo</h1><p>Page not found. <a href="${site.pathname}?lang=en">Return to practice</a></p><p lang="ar" dir="rtl">الصفحة غير موجودة. <a href="${site.pathname}?lang=ar">العودة إلى التدريب</a></p></main></body></html>`,
);
for (const entry of readdirSync("dist", { recursive: true, withFileTypes: true })) {
  if (entry.isDirectory()) continue;
  const path = (entry.parentPath + "/" + entry.name).replaceAll("\\", "/").replace(/^dist\//, "");
  if (!entry.isFile() || !generated.has(path))
    throw Error("Unexpected build file, review before distributing: " + path);
}
console.log(urls.length, "URLs for", site.href);
