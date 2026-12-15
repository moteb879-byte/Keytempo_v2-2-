import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import { preview, verifyPage } from "../tools/server.mjs";

test("occupied port and unrelated pages cannot become Keytempo audit targets", async (t) => {
  const other = createServer((_, response) => response.end("<title>Another project</title>"));
  other.listen(0, "127.0.0.1");
  await once(other, "listening");
  t.after(() => other.close());
  const port = other.address().port;
  await assert.rejects(verifyPage(other, "/"), /Unexpected Keytempo/);
  const { server, checks } = await preview(port);
  t.after(() => server.close());
  assert.notEqual(port, server.address().port);
  assert.match(checks["/"].title, /Keytempo$/);
  assert.equal(checks["/library/ar.json"].passages, 344);
  assert.equal(checks["/library/en.json"].passages, 328);
  for (const route of ["/", "/ar/library/", "/en/accuracy/"])
    assert.equal((await verifyPage(server, route)).url, "http://127.0.0.1:" + server.address().port + route);
  assert.equal(other.listening, true);
});
