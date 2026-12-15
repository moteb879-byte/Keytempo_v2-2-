// Optional file:// review copy. Keep this tree separate from the HTTP distribution.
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
const trainer = read("script.js")
  .replace(
    /const response = await fetch\("library\/"[\s\S]+?const rows = await response.json\(\);/,
    () => "const rows = " + JSON.stringify(rows) + "[lang];",
  )
  .replace('a.dataset.page + "/"', 'a.dataset.page + "/index.html"')
  .replace('let preferred = "en";', 'let preferred = "ar";')
  .replace("if (location.search) {", 'if (location.protocol !== "file:" && location.search) {');
if (
  trainer.includes('fetch("library/') ||
  !trainer.includes('a.dataset.page + "/index.html"') ||
  !trainer.includes(rows.ar[0].id)
)
  throw Error("Check the offline trainer adapter");
for (const asset of ["style.css", "reader.css", "core.js", "settings.js"]) write(asset, read(asset));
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
