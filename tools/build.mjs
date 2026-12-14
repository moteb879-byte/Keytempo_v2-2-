import { readFileSync, writeFileSync, copyFileSync, mkdirSync } from "node:fs";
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
if (adsEnabled) throw Error("Configure an approved provider and consent adapter first");
const url = (path) => new URL(path, site).href;
const html = (str) =>
  str.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const write = (path, body) => {
  mkdirSync(dirname("dist/" + path), { recursive: true });
  writeFileSync("dist/" + path, body + "\n");
};
const pages = JSON.parse(read("content/pages.json"));
const articles = ["accuracy", "rhythm", "numbers", "switching"];
const urls = [];
const index = read("index.html");
const brand = index.match(/<div class="brand"[^>]*>([\s\S]+?)<\/div>/)[1];
const icon = index.match(/<link\s+rel="icon"[^>]+>/)[0];
const langNames = { en: "English", ar: "العربية" };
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
  if (article) data.headline = title;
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
  const ar = lang === "ar",
    other = ar ? "en" : "ar";
  const local = pages[lang];
  for (const [slug, { title, description, sections }] of Object.entries(local)) {
    const article = articles.includes(slug);
    const path = lang + "/" + slug + "/";
    const trainingLang = { "arabic-test": "ar", "english-test": "en" }[slug] || lang;
    const base = "../../?lang=" + trainingLang;
    const mode = slug.endsWith("-test") ? "timed" : slug === "keyboard" ? "row" : "readyTexts";
    const target = base + "&amp;mode=" + mode + (slug === "library" ? "&amp;picker=1" : "");
    const action =
      slug === "library"
        ? ar
          ? "تصفّح النصوص"
          : "Browse passages"
        : slug.endsWith("-test")
          ? ar
            ? "ابدأ اختبار 30 ثانية"
            : "Start a 30-second test"
          : ar
            ? "افتح التدريب"
            : "Open trainer";
    const related =
      slug === "articles"
        ? articles
        : article
          ? ["articles", "practice", "library"]
          : ["arabic-test", "english-test", "keyboard", "practice", "library", "lessons", "articles"];
    const links = related
      .filter((k) => k !== slug)
      .map((k) => '<li><a href="../' + k + '/">' + html(local[k].title) + "</a></li>")
      .join("");
    const nav = ["about", "faq", "privacy", "terms", "contact"]
      .map((k) => '<a href="../' + k + '/">' + html(local[k].title) + "</a>")
      .join("");
    const samples =
      slug === "library"
        ? JSON.parse(read("library/" + lang + ".json"))
            .filter((p) => p.id.endsWith("-v3-1"))
            .map(
              (p) =>
                `<section><h2><a href="${base}&amp;mode=readyTexts&amp;id=${p.id}">${html(p.title)}</a></h2><p>${html(p.text)}</p></section>`,
            )
            .join("")
        : "";
    write(
      path + "index.html",
      `<!doctype html>
<html lang="${lang}" dir="${ar ? "rtl" : "ltr"}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
${meta(path, title + " | Keytempo", description, lang, slug, article)}
${icon}
<link rel="stylesheet" href="../../style.css">
</head><body class="reader">
<header class="topbar"><div class="topbar-inner">
<a class="brand" lang="en" dir="ltr" href="../../?lang=${lang}">${brand}</a>
<nav><a href="../library/">${ar ? "المكتبة" : "Library"}</a><a href="../articles/">${ar ? "المقالات" : "Articles"}</a><a lang="${other}" href="../../${other}/${slug}/" hreflang="${other}">${langNames[other]}</a></nav></div></header>
<main><article><h1>${html(title)}</h1><p class="lead">${html(description)}</p>
${["privacy", "terms", "contact", "articles"].includes(slug) ? "" : '<a class="primary" href="' + target + '">' + action + "</a>"}
${slug === "contact" ? '<a class="primary" href="' + repository + '" rel="noreferrer">Keytempo · GitHub</a>' : ""}
${sections.map(([heading, text]) => "<section><h2>" + html(heading) + "</h2><p>" + html(text) + "</p></section>").join("\n")}
${samples}
${article ? '<aside hidden data-ad-slot="article-end" aria-label="' + (ar ? "إعلان" : "Advertisement") + '"></aside>' : ""}
</article><h2>${ar ? "اقرأ أيضا" : "Further reading"}</h2><ul class="links">${links}</ul></main>
<footer class="site-footer"><nav>${nav}</nav></footer></body></html>`,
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
  "core.js",
  "script.js",
  "share.png",
  "manifest.webmanifest",
  "icon-192.png",
  "icon-512.png",
  "library/en.json",
  "library/ar.json",
])
  copyFileSync(file, "dist/" + file);
write(
  "_headers",
  `/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  Content-Security-Policy: default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'
  Cache-Control: public, max-age=0, must-revalidate
/library/*
  Cache-Control: public, max-age=3600, must-revalidate`,
);
console.log(urls.length, "URLs for", site.href);
