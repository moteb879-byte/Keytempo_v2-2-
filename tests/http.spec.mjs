import { test, expect } from "@playwright/test";
test("all sitemap routes, robots, libraries and social image over loopback", async ({ request }) => {
  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.ok()).toBe(true);
  const paths = [...(await sitemap.text()).matchAll(/<loc>(.*?)<\/loc>/g)];
  expect(paths).toHaveLength(33);
  for (const [, url] of paths) {
    const response = await request.get(new URL(url).pathname);
    expect(response.status()).toBe(200);
    expect(await response.text()).toContain("<h1");
  }
  for (const path of [
    "robots.txt",
    "manifest.webmanifest",
    "icon-192.png",
    "icon-512.png",
    "library/en.json",
    "library/ar.json",
    "share.png",
    "script.js",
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
  expect(home.headers()["content-security-policy"]).toContain("script-src 'self'");
  expect(home.headers()["x-frame-options"]).toBe("DENY");
  expect((await request.post("/")).status()).toBe(405);
});
