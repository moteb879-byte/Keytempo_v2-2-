import Tempo from "../core.js";
// One statically rendered reading template. No client script or trainer state on content pages.
const articleIds = ["accuracy", "rhythm", "numbers", "switching"];
const topics = {
  daily: ["Everyday life", "الحياة اليومية"],
  science: ["Science & chemistry", "العلوم والكيمياء"],
  technology: ["Technology", "التقنية"],
  culture: ["History & culture", "التاريخ والثقافة"],
  nature: ["Nature & environment", "الطبيعة والبيئة"],
  business: ["Business & economics", "الأعمال والاقتصاد"],
  stories: ["Short stories", "قصص قصيرة"],
  education: ["Education & knowledge", "التعليم والمعرفة"],
  travel: ["Travel & geography", "السفر والجغرافيا"],
  advanced: ["Advanced typing", "تدريب متقدم"],
};
export function renderReader({ lang, slug, local, rows, brand, icon, meta, html, repository }) {
  const ar = lang === "ar",
    other = ar ? "en" : "ar",
    t = (en, arabic) => (ar ? arabic : en);
  const { title, description, sections } = local[slug];
  const article = articleIds.includes(slug);
  const path = lang + "/" + slug + "/";
  const trainingLang = { "arabic-test": "ar", "english-test": "en" }[slug] || lang;
  const base = "../../?lang=" + trainingLang;
  const isTest = slug.endsWith("-test");
  const legal = ["privacy", "terms", "about", "contact", "faq"].includes(slug);
  const category =
    article || slug === "articles"
      ? t("Learning journal", "مقالات تعليمية")
      : legal
        ? t("About Keytempo", "عن المنصة")
        : isTest
          ? t("Speed test", "اختبار السرعة")
          : t("Training room", "مساحة التدريب");
  const sectionLinks = sections
    .map(([h], i) => '<li><a href="#part-' + i + '">' + html(h) + "</a></li>")
    .join("");
  const wordCount = sections
    .map(([, p]) => p)
    .join(" ")
    .split(/\s+/).length;
  const number = (n) => n.toLocaleString(ar ? "ar-EG" : "en");
  const readTime = article ? " · " + t(Math.ceil(wordCount / 180) + " min read", "قراءة في دقيقتين") : "";
  const extra = slug === "library" ? " · " + number(rows.length) + t(" passages", " نصا") : "";
  const mode =
    slug === "keyboard" || slug === "lessons" ? "row" : slug === "practice" ? "dailyWarm" : "readyTexts";
  const target =
    base +
    "&amp;mode=" +
    mode +
    (slug === "library" ? "&amp;picker=1" : mode === "row" ? "&amp;row=home" : "");
  const label =
    slug === "library"
      ? t("Search all texts", "ابحث في كل النصوص")
      : mode === "dailyWarm"
        ? t("Start the daily minute", "ابدأ دقيقة اليوم")
        : mode === "row"
          ? t("Practice the home row", "تدرّب على صف الارتكاز")
          : t("Open trainer", "افتح التدريب");
  const start = (href, name, cl = "primary") => '<a class="' + cl + '" href="' + href + '">' + name + "</a>";
  let controls = start(target, label);
  if (isTest)
    controls = [30, 15, 60]
      .map((n) =>
        start(
          base + "&amp;mode=timed&amp;seconds=" + n,
          t("Start a " + n + "-second test", "ابدأ اختبار " + number(n) + " ثانية"),
          n === 30 ? "primary" : "secondary",
        ),
      )
      .join("");
  if (["numbers", "accuracy", "practice", "keyboard"].includes(slug)) {
    const [preset, name] = {
      numbers: ["N2", t("Try 30 seconds of numbers", "تحدي الأرقام في ٣٠ ثانية")],
      accuracy: ["S2", t("Try a spelling challenge", "جرّب تحدي الإملاء")],
      practice: ["T1", t("Try a short passage", "تحدي النصوص القصيرة")],
      keyboard: ["C1", t("Try a coding challenge", "جرّب تحدي البرمجة")],
    }[slug];
    controls += start(base + "&amp;challenge=" + (ar ? "A" : "E") + preset + "-30-0428", name, "secondary");
  }
  if (slug === "contact")
    controls = '<a class="primary" href="' + repository + '" rel="noreferrer">Keytempo · GitHub</a>';
  if (["terms", "privacy", "articles", "faq"].includes(slug)) controls = "";
  const content = sections
    .map(([heading, text], i) => {
      const content = "<p>" + html(text) + "</p>";
      if (slug === "faq")
        return (
          '<details id="part-' +
          i +
          '"><summary><h2>' +
          html(heading) +
          "</h2></summary>" +
          content +
          "</details>"
        );
      return '<section id="part-' + i + '"><h2>' + html(heading) + "</h2>" + content + "</section>";
    })
    .join("");
  const samples =
    slug === "library"
      ? '<div class="samples">' +
        rows
          .filter((r) => r.id.endsWith("-v3-1") || r.poetrySource)
          .map(
            (r) =>
              '<section><span class="topic">' +
              html(r.poetrySource ? (ar ? "الشعر" : "Poetry") : topics[r.category][Number(ar)]) +
              '</span><h2><a href="' +
              base +
              "&amp;mode=readyTexts&amp;id=" +
              r.id +
              '">' +
              html(r.title) +
              "</a></h2><p>" +
              html(r.text) +
              "</p>" + (r.poetrySource ? '<small class="poem-credit">' + html(Tempo.poemCredit(r)) + "</small>" : "") + "</section>",
          )
          .join("") +
        "</div>"
      : "";
  const related =
    slug === "articles"
      ? articleIds
      : article
        ? [...articleIds.filter((k) => k !== slug), "practice"]
        : ["arabic-test", "english-test", "keyboard", "practice", "library", "lessons", "articles"];
  const links = related
    .filter((k) => k !== slug)
    .map(
      (k) =>
        '<li><a href="../' +
        k +
        '/"><strong>' +
        html(local[k].title) +
        "</strong>" +
        (slug === "articles" ? "<span>" + html(local[k].description) + "</span>" : "") +
        "</a></li>",
    )
    .join("");
  const nav = ["about", "faq", "privacy", "terms", "contact"]
    .map((k) => '<a href="../' + k + '/">' + html(local[k].title) + "</a>")
    .join("");
  const sidenav =
    slug === "faq"
      ? ""
      : '<nav class="contents" aria-label="' +
        t("On this page", "في هذه الصفحة") +
        '"><b>' +
        t("On this page", "في هذه الصفحة") +
        "</b><ol>" +
        sectionLinks +
        "</ol></nav>";
  const training =
    '<a class="back" href="../../?lang=' + lang + '">' + t("Return to trainer", "العودة إلى المدرب") + "</a>";
  return `<!doctype html>
<html lang="${lang}" dir="${ar ? "rtl" : "ltr"}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
${meta(path, title + " | Keytempo", description, lang, slug, article)}
${icon}
<link rel="stylesheet" href="../../reader.css">
</head><body class="reader">
<a class="skip" href="#main">${t("Skip to content", "انتقل إلى المحتوى")}</a>
<header class="topbar"><div class="topbar-inner">
<a class="brand" lang="en" dir="ltr" href="../../?lang=${lang}">${brand}</a>
<nav aria-label="${t("Explore", "استكشف")}"><a href="../../?lang=${lang}">${t("Practice", "تدريب")}</a><a href="../library/">${t("Library", "المكتبة")}</a><a href="../articles/">${t("Articles", "المقالات")}</a><a class="locale" lang="${other}" href="../../${other}/${slug}/" hreflang="${other}">${t("العربية", "English")}</a></nav></div></header>
<main id="main" tabindex="-1">
<article>
<header class="mast"><div class="eyebrow">${category}${readTime}${extra}</div>
<h1>${html(title)}</h1><p class="lead">${html(description)}</p>
${controls ? '<div class="actions">' + controls + "</div>" : ""}</header>
<div class="reading-layout"><div class="prose">${content}${samples}
${article ? '<aside hidden data-ad-slot="article-end" aria-label="' + t("Advertisement", "إعلان") + '"></aside>' : ""}</div>
<aside class="rail">${sidenav}${training}</aside></div>
</article><section class="more"><h2>${slug === "articles" ? t("All guides", "كل الأدلة") : t("Continue learning", "تابع التدريب")}</h2><ul class="links">${links}</ul></section></main>
<footer class="site-footer"><nav aria-label="${t("Project information", "معلومات المنصة")}">${nav}<a class="jump-top" href="#main">${t("Back to top", "العودة للأعلى")} ↑</a></nav></footer></body></html>`;
}
