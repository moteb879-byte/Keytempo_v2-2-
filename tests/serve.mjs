import { test as base, expect } from "@playwright/test";
import { preview } from "../tools/server.mjs";

// Each worker owns an ephemeral listener. Never attach to an existing server.
export const test = base.extend({
  trainerURL: [
    async ({}, use) => {
      const { server, checks } = await preview(0);
      try {
        const { url, title } = checks["/"];
        console.log("Verified", url, title);
        await use(url);
      } finally {
        await new Promise((done) => {
          server.close(done);
          server.closeAllConnections();
        });
      }
    },
    { scope: "worker" },
  ],
  baseURL: async ({ trainerURL }, use) => use(trainerURL),
});
export { expect };
