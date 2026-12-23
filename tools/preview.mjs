// Optional file:// review copy. Keep this tree separate from the HTTP distribution.
import { minify } from "terser";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
const dir = "offline-preview";
const read = (name) => readFileSync(join("dist", name), "utf8");
function write(name, data) {
  const path = join(dir, name);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, data);
}
const rows = Object.fromEntries(
  ["ar", "en"].map((lang) => [lang, JSON.parse(read("library/" + lang + ".json"))]),
);
// Adapt the uncompressed source before bundling. The HTTP distribution is minified.
const trainer = readFileSync("script.js", "utf8")
  .replace(
    /const response = await fetch\("library\/"[\s\S]+?const rows = await response.json\(\);/,
    () => "const rows = " + JSON.stringify(rows) + "[lang];",
  )
  .replace(
    /  const pendingSpeed = new Map\(\);[\s\S]+?\n  }\n  \/\/ Keep normal actions/,
    "  const ensureSpeed = ensureLibrary;\n  // Keep normal actions",
  )
  .replace('a.dataset.page + "/"', 'a.dataset.page + "/index.html"')
  .replace('let preferred = "en";', 'let preferred = "ar";');
if (
  trainer.includes("fetch(") ||
  !trainer.includes("const ensureSpeed = ensureLibrary;") ||
  !trainer.includes('a.dataset.page + "/index.html"') ||
  !trainer.includes(rows.ar[0].id)
)
  throw Error("Check the offline trainer adapter");
for (const asset of ["style.css", "reader.css", "core.js", "settings.js", "leaders.js"]) write(asset, read(asset));
write("script.js", trainer);
const paths = [...read("sitemap.xml").matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
for (const path of paths) {
  const file = path.slice(paths[0].length) + "index.html";
  const html = read(file)
    .replace(/<link rel="manifest"[^>]+>/, "")
    .replace("<head>", '<head><meta name="robots" content="noindex">')
    .replace(/href="((?:\.\.\/|ar\/|en\/)[a-z./-]*\/)(?=[?"])/g, 'href="$1index.html');
  write(file, html);
}
console.log("Open offline-preview/index.html locally for review only.");

// Portable review copy for phones. Keep all internal navigation within the current file.
// Never copy the reviewer's file path or a temporary hosting URL into an invitation.
const portablePages = [];
for (const path of paths.slice(1)) {
  const route = path.slice(paths[0].length, -1);
  if (!/^(ar|en)\/[a-z-]+$/.test(route)) throw Error("Unexpected reader path");
  const [lang] = route.split("/");
  const source = readFileSync(join(dir, route, "index.html"), "utf8");
  const body = source.match(/<body class="reader">([\s\S]*?)<\/body>/)?.[1];
  if (!body) throw Error("Invalid reader page " + route);
  const contents = body
    .replaceAll('href="../../index.html?', 'href="?')
    .replace(/href="\.\.\/\.\.\/(ar|en)\/([a-z-]+)\/index\.html"/g, 'href="?read=$1/$2"')
    .replace(/href="\.\.\/([a-z-]+)\/index\.html"/g, 'href="?read=' + lang + '/$1"');
  if (contents.includes('href="../')) throw Error("Unresolved link on " + route);
  portablePages.push('<template id="reader-' + route + '">' + contents + "</template>");
}
// Store data as inert JSON so opening the portable file does not compile both catalogs.
const catalogs = Object.entries(rows)
  .map(
    ([lang, data]) =>
      '<script type="application/json" id="review-passages-' +
      lang +
      '">' +
      JSON.stringify(data).replaceAll("<", "\\u003c") +
      "</script>",
  )
  .join("\n");
const inline = trainer
  .replace(
    "const rows = " + JSON.stringify(rows) + "[lang];",
    () => 'const rows = JSON.parse(document.getElementById("review-passages-" + lang).textContent);',
  )
  .replace('language + "/" + a.dataset.page + "/index.html"', '"?read=" + language + "/" + a.dataset.page')
  .replace("const value = local ? code : link.href;", "const value = code;");
if (!inline.includes('"?read=" + language') || !inline.includes("const value = code;"))
  throw Error("Review portable navigation and sharing");
if (!inline.includes("review-passages-") || inline.includes(rows.ar[0].id))
  throw Error("Portable catalog adapter did not isolate the data");
const { code } = await minify(inline, { ecma: 2020, compress: { passes: 2 } });
if (!code) throw Error("Empty portable trainer");
const runtime = [read("core.js"), read("settings.js"), read("leaders.js"), code].join("\n;\n");
if (/<\/script/i.test(runtime)) throw Error("Unsafe inline script terminator");
const entry = readFileSync(join(dir, "index.html"), "utf8")
  .replace(/<script src="(?:core|script)\.js" defer><\/script>/g, "")
  .replace(/<link rel="stylesheet" href="style.css"\s*\/>/,
    () => "<style>" + read("style.css") + "\n" + read("reader.css") + "</style>")
  .replace(/href="(ar|en)\/([a-z-]+)\/index\.html"/g, 'href="?read=$1/$2"');
const boot = [
  'const route = new URLSearchParams(location.search).get("read");',
  'const page = document.getElementById("reader-" + route);',
  'if (page instanceof HTMLTemplateElement) {',
  '  document.documentElement.lang = route.split("/")[0];',
  '  document.documentElement.dir = route.startsWith("ar/") ? "rtl" : "ltr";',
  '  document.body.className = "reader";',
  '  document.body.replaceChildren(page.content);',
  '  document.title = document.querySelector("h1").textContent + " | Keytempo";',
  '} else {',
  runtime,
  '}',
].join("\n");
write("Keytempo-Preview.html", entry.replace("</body>", () =>
  catalogs + "\n" + portablePages.join("\n") + "\n<script>\n" + boot + "\n</script></body>"));
console.log("Single-file review: offline-preview/Keytempo-Preview.html");
