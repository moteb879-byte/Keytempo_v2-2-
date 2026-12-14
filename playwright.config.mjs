import { defineConfig } from "@playwright/test";
const webkit = process.env.KEYTEMPO_ENGINE === "webkit";
export default defineConfig({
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
