import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { adaptTrainer } from "../tools/offline.mjs";

test("offline adapter accepts LF and CRLF and rejects residual fetch calls", () => {
  const text = readFileSync("script.js", "utf8").replaceAll("\r\n", "\n");
  const rows = { ar: [{ id: "ar-fixture" }], en: [{ id: "en-fixture" }] };
  const result = adaptTrainer(text, rows);
  assert.equal(adaptTrainer(text.replaceAll("\n", "\r\n"), rows), result);
  assert.ok(result.includes("en-fixture") && result.includes("ar-fixture"));
  assert.ok(!result.includes("fetch("));
  assert.ok(result.includes("function loadingMessage("), "keep shared UI helpers after the speed loader");
  assert.throws(() => adaptTrainer(text + "\nfetch('other');", rows), /offline trainer adapter/);
});
