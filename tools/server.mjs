import { once } from "node:events";
import { headers } from "./headers.mjs";
import http from "node:http";
import { readFileSync, readdirSync } from "node:fs";
import { extname, join } from "node:path";
import { pathToFileURL } from "node:url";
export function serve(port = 0, root = "dist") {
  const files = new Map();
  const types = {
    ".html": "text/html",
    ".js": "text/javascript",
    ".css": "text/css",
    ".json": "application/json",
    ".xml": "application/xml",
    ".txt": "text/plain",
    ".png": "image/png",
    ".webmanifest": "application/manifest+json",
  };
  for (const file of readdirSync(root, { recursive: true })) {
    const type = types[extname(file)];
    if (!type) continue;
    const path = "/" + file.replaceAll("\\", "/");
    const resource = { type, body: readFileSync(join(root, file)) };
    files.set(path, resource);
    if (path.endsWith("/index.html")) files.set(path.slice(0, -10), resource);
  }
  return http
    .createServer((req, res) => {
      const path = req.url.split("?")[0];
      if (!["GET", "HEAD"].includes(req.method))
        return res.writeHead(405, { ...headers, Allow: "GET, HEAD" }).end();
      if (!path.endsWith("/") && files.has(path + "/")) {
        return res.writeHead(308, { ...headers, Location: path + "/" + req.url.slice(path.length) }).end();
      }
      const resource = files.get(path) || files.get("/404.html");
      if (!resource) return res.writeHead(404, headers).end();
      res.writeHead(files.has(path) ? 200 : 404, {
        ...headers,
        "Content-Type": resource.type + (resource.type.startsWith("text/") ? "; charset=utf-8" : ""),
        "Content-Length": resource.body.length,
      });
      res.end(resource.body);
    })
    .listen(port, "127.0.0.1");
}
// Never report a URL until the actual trainer and both language files respond.
export async function preview(port = 4178) {
  let server = serve(port);
  try {
    await once(server, "listening");
  } catch (error) {
    if (error.code !== "EADDRINUSE") throw error;
    server = serve(0);
    await once(server, "listening");
  }
  const base = "http://127.0.0.1:" + server.address().port + "/";
  const checks = {};
  try {
    for (const path of [
      "",
      "script.js",
      "ar/library/",
      "en/library/",
      "library/ar.json",
      "library/en.json",
    ]) {
      const response = await fetch(base + path, { redirect: "error", signal: AbortSignal.timeout(6000) });
      const text = await response.text();
      if (response.status !== 200 || !text || (!path && !text.includes('id="capture"')))
        throw Error("Preview failed: " + path);
      const check = { status: response.status };
      if (path.endsWith(".json")) {
        const rows = JSON.parse(text);
        if (
          !Array.isArray(rows) ||
          rows.length < 300 ||
          !rows.every((row) => path === "library/" + row.language + ".json")
        )
          throw Error("Invalid library " + path);
        check.passages = rows.length;
      }
      checks["/" + path] = check;
    }
    return { server, url: base + "?lang=ar", checks };
  } catch (error) {
    server.close();
    throw error;
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { url } = await preview(Number(process.env.PORT || 4178));
  console.log("Preview verified. Open " + url + " (Ctrl+C to stop)");
}
