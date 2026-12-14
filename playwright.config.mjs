import { join } from "node:path";
import { defineConfig } from "@playwright/test";
const webkit = process.env.KEYTEMPO_ENGINE === "webkit";
const results = process.env.KEYTEMPO_RESULTS;
export default defineConfig({
  reporter: results
    ? [
        ["list"],
        ["json", { outputFile: join(results, "playwright.json") }],
        ["html", { outputFolder: join(results, "playwright-report"), open: "never" }],
      ]
    : "list",
  testDir: "tests",
  testMatch: "*.spec.mjs",
  forbidOnly: true,
  workers: 1,
  globalSetup: "./tests/serve.mjs",
  use: {
    baseURL: "http://127.0.0.1:4191",
    browserName: webkit ? "webkit" : "chromium",
    launchOptions: webkit ? {} : { chromiumSandbox: true },
    reducedMotion: "reduce",
  },
  projects: [
    { name: "http", testMatch: "http.spec.mjs" },
    ...[360, 768, 1280].map((width) => ({
      name: "width-" + width,
      testMatch: "trainer.spec.mjs",
      use: { viewport: { width, height: 860 }, hasTouch: width < 800, isMobile: width < 800 },
    })),
  ],
});
