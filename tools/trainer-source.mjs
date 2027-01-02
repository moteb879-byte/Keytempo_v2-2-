import { readFileSync } from "node:fs";

// One deferred request for both HTTP and portable builds. No new browser global.
export function trainerSource() {
  const parts = ["history-store.js", "script.js"].map((file) => readFileSync(file, "utf8"));
  return "(() => {\n" + parts.join("\n;\n") + "\n})();";
}
