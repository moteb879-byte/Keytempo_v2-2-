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
  ]) {
    expect((await request.get("/" + path)).ok()).toBe(true);
  }
  expect((await request.get("/package.json")).status()).toBe(404);
});
