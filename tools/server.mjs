import { createHash } from "node:crypto";
import { once } from "node:events";
import { headers } from "./headers.mjs";
import { gzipSync } from "node:zlib";
import http from "node:http";
import { readFileSync, readdirSync } from "node:fs";
import { extname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
export const project = fileURLToPath(new URL("../", import.meta.url));
const dist = join(project, "dist");
export function serve(port = 0, root = dist) {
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
    // The same weak validator covers both the plain and compressed representations.
    resource.etag = 'W/"' + createHash("sha256").update(resource.body).digest("base64url") + '"';
    if (type !== "image/png" && resource.body.length > 1024) resource.gzip = gzipSync(resource.body);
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
      const found = files.get(path);
      const resource = found || files.get("/404.html");
      if (!resource) return res.writeHead(404, headers).end();
      const cache = { ...headers, Vary: "Accept-Encoding" };
      if (found) {
        cache.ETag = resource.etag;
        const tags = req.headers["if-none-match"];
        if (
          tags &&
          (tags.trim() === "*" ||
            tags.split(",").some((tag) => tag.trim().replace(/^W\//, "") === resource.etag.slice(2)))
        )
          return res.writeHead(304, cache).end();
      }
      const gzip =
        resource.gzip &&
        (req.headers["accept-encoding"] || "").split(",").some((entry) => {
          const [name, quality] = entry.trim().split(/\s*;\s*q=/i);
          return name.toLowerCase() === "gzip" && (quality === undefined || Number(quality) > 0);
        });
      const body = gzip ? resource.gzip : resource.body;
      res.writeHead(found ? 200 : 404, {
        ...cache,
        "Content-Type": resource.type + (resource.type.startsWith("text/") ? "; charset=utf-8" : ""),
        ...(gzip ? { "Content-Encoding": "gzip" } : {}),
        "Content-Length": body.length,
      });
      res.end(body);
    })
    .listen(port, "127.0.0.1");
}
// Only accept an exact copy of this project's generated page on our loopback socket.
export async function verifyPage(server, route) {
  const address = server.address();
  if (
    address.address !== "127.0.0.1" ||
    !["/", "/ar/library/", "/en/library/", "/en/accuracy/"].includes(route)
  )
    throw Error("Invalid local audit target");
  const url = "http://127.0.0.1:" + address.port + route;
  const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(6000) });
  const body = await response.text();
  const title = body.match(/<title>([^<]+)<\/title>/)?.[1];
  if (
    response.status !== 200 ||
    !title?.endsWith("| Keytempo") ||
    (route === "/" &&
      !['id="capture"', 'id="word-track"', 'id="starter-passages"'].every((marker) =>
        body.includes(marker),
      )) ||
    body !== readFileSync(join(dist, route.slice(1), "index.html"), "utf8")
  )
    throw Error("Unexpected Keytempo page at " + url);
  return { url, title, status: response.status };
}
// Never report a URL until the actual trainer and both language files respond.
export async function preview(port = 43178) {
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
      if (!path || path.endsWith("/")) {
        checks["/" + path] = await verifyPage(server, "/" + path);
        continue;
      }
      const response = await fetch(base + path, { redirect: "error", signal: AbortSignal.timeout(6000) });
      const text = await response.text();
      if (response.status !== 200 || !text || text !== readFileSync(join(dist, path), "utf8"))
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
  const { url } = await preview(Number(process.env.PORT || 43178));
  console.log("Keytempo · " + dist);
  console.log("Preview verified. Open " + url + " (Ctrl+C to stop)");
}
