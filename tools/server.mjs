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
      const resource = files.get(path);
      if (!resource || !["GET", "HEAD"].includes(req.method)) return res.writeHead(404).end();
      res.writeHead(200, {
        "Content-Type": resource.type,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "no-cache",
        "Content-Length": resource.body.length,
      });
      res.end(resource.body);
    })
    .listen(port, "127.0.0.1");
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const server = serve(Number(process.env.PORT || 4178));
  server.on("listening", () => console.log("http://127.0.0.1:" + server.address().port + "/"));
}
