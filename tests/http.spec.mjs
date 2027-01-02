import { test, expect } from "./serve.mjs";
test("all sitemap routes, robots, libraries and social image over loopback", async ({ request }) => {
  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.ok()).toBe(true);
  const paths = [...(await sitemap.text()).matchAll(/<loc>(.*?)<\/loc>/g)];
  expect(paths).toHaveLength(33);
  for (const [, url] of paths) {
    const response = await request.get(new URL(url).pathname);
    expect(response.status()).toBe(200);
    expect(await response.text()).toContain("<h1");
    const etag = response.headers().etag;
    expect(etag).toMatch(/^W\/"[A-Za-z0-9_-]+"$/);
    const repeat = await request.get(new URL(url).pathname, { headers: { "If-None-Match": etag } });
    expect(repeat.status()).toBe(304);
    expect(repeat.headers().etag).toBe(etag);
    expect(await repeat.body()).toHaveLength(0);
  }
  for (const path of [
    "robots.txt",
    "manifest.webmanifest",
    "icon-192.png",
    "icon-512.png",
    "library/en.json",
    "library/ar.json",
    "library/ar-speed.json",
    "library/en-speed.json",
    "share.png",
    "script.js",
    "settings.js",
    "core.js",
    "style.css",
    "reader.css",
  ]) {
    expect((await request.get("/" + path)).ok()).toBe(true);
  }
  expect((await request.get("/package.json")).status()).toBe(404);
});
test("protected preview headers, correct relative links and missing pages", async ({ request }) => {
  const redirect = await request.get("/en/library?q=test", { maxRedirects: 0 });
  expect(redirect.status()).toBe(308);
  expect(redirect.headers().location).toBe("/en/library/?q=test");
  const missing = await request.get("/ar/missing/");
  expect(missing.status()).toBe(404);
  expect(await missing.text()).toContain("noindex");
  const home = await request.head("/");
  expect(await (await request.get("/")).text()).toContain('id="starter-passages"');
  expect(home.headers()["content-security-policy"]).toContain("script-src 'self'");
  expect(home.headers()["x-frame-options"]).toBe("DENY");
  const compressed = await request.get("/script.js", { headers: { "Accept-Encoding": "gzip" } });
  const plain = await request.get("/script.js", { headers: { "Accept-Encoding": "gzip;q=0, identity" } });
  expect(compressed.headers()["content-encoding"]).toBe("gzip");
  expect(plain.headers()["content-encoding"]).toBeUndefined();
  expect(await compressed.text()).toEqual(await plain.text());
  expect(Number(compressed.headers()["content-length"])).toBeLessThan(
    Number(plain.headers()["content-length"]),
  );
  const tag = plain.headers().etag;
  for (const [accepted, expected] of [
    ["gzip, br", "br"],
    ["br;q=0.2, gzip;q=0.8", "gzip"],
    ["br;q=0, gzip", "gzip"],
    ["gzip;q=0, br;q=0", undefined],
    ["br;q=0.2, identity;q=1", undefined],
  ]) {
    const headers = { "Accept-Encoding": accepted };
    const result = await request.get("/script.js", { headers });
    expect(result.headers()["content-encoding"]).toBe(expected);
    expect(result.headers().etag).toBe(tag);
    expect(await result.text()).toEqual(await plain.text());
    const head = await request.head("/script.js", { headers });
    expect(head.headers()["content-length"]).toBe(result.headers()["content-length"]);
    expect(head.headers().vary).toBe("Accept-Encoding");
  }
  expect(compressed.headers().etag).toBe(tag);
  const conditional = (value) => ({ headers: { "If-None-Match": value } });
  const again = await request.head("/script.js", conditional('"stale", ' + tag.slice(2)));
  expect(again.status()).toBe(304);
  expect(again.headers().vary).toBe("Accept-Encoding");
  expect((await request.get("/script.js", conditional('"stale"'))).status()).toBe(200);
  expect((await request.get("/index.html?lang=ar", conditional(home.headers().etag))).status()).toBe(304);
  expect((await request.get("/missing", conditional("*"))).status()).toBe(404);
  expect((await request.post("/", conditional("*"))).status()).toBe(405);
  expect((await request.post("/")).status()).toBe(405);
});

test("strict styles and scripts apply to both policy pages and trainer", async ({ request }) => {
  for (const path of ["/", "/ar/privacy/", "/en/privacy/"]) {
    const response = await request.get(path);
    const csp = response.headers()["content-security-policy"];
    expect(csp).toContain("style-src 'self'; style-src-attr 'none'");
    expect(csp).toContain("script-src 'self';");
    expect(csp).not.toContain("unsafe-inline");
    expect(await response.text()).not.toMatch(/<style\b|\sstyle\s*=/i);
  }
});
