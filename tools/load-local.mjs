// Run after build:production. The only target is a fresh, loopback-only preview.
// A separate process keeps client CPU and RSS out of the server measurements.
import { fork } from "node:child_process";
import { once } from "node:events";
import { Agent, get } from "node:http";
import { freemem } from "node:os";
import { setTimeout as pause } from "node:timers/promises";
import { serve } from "./server.mjs";

if (process.send && process.argv[2] === "preview") {
  const server = serve(0);
  await once(server, "listening");
  process.send(server.address().port);
  let peak = 0;
  const sample = () => { peak = Math.max(peak, process.memoryUsage.rss()); };
  const timer = setInterval(sample, 100);
  process.on("message", () => {
    sample();
    process.send({ cpu: process.cpuUsage(), peak, now: performance.now() });
    peak = 0;
  });
  process.on("disconnect", () => {
    clearInterval(timer);
    server.close();
    server.closeAllConnections();
  });
} else {
  const server = fork(new URL(import.meta.url), ["preview"]);
  const paths = ["/?lang=ar", "/style.css", "/core.js", "/script.js", "/?lang=en", "/ar/library/", "/en/accuracy/"];
  const rows = [];
  const round = (n) => Math.round(n * 100) / 100;
  const sample = async () => {
    const reply = once(server, "message");
    server.send("sample");
    return (await reply)[0];
  };
  try {
    const [port] = await once(server, "message");
    for (const clients of [10, 50, 100, 250, 500]) {
      if (freemem() < 512 * 1024 ** 2) break;
      const agent = new Agent({ keepAlive: true, maxSockets: clients });
      const times = [];
      let errors = 0;
      let sent = 0;
      const before = await sample();
      const start = performance.now();
      async function client() {
        while (performance.now() - start < 4000 && errors < 25) {
          const path = paths[sent++ % paths.length];
          const t = performance.now();
          const success = await new Promise((resolve) => {
            const req = get({
              hostname: "127.0.0.1", port, path, agent, headers: { "Accept-Encoding": "br, gzip" },
            }, (res) => {
              res.on("error", () => resolve(false));
              res.on("end", () => resolve(res.complete && res.statusCode === 200));
              res.resume();
            });
            req.setTimeout(5000, () => req.destroy());
            req.on("error", () => resolve(false));
          });
          times.push(performance.now() - t);
          if (!success) errors++;
        }
      }
      await Promise.all(Array.from({ length: clients }, client));
      const ms = performance.now() - start;
      const after = await sample();
      agent.destroy();
      times.sort((a, b) => a - b);
      const percentile = (p) => round(times[Math.ceil(times.length * p) - 1]);
      const cpu = after.cpu.user + after.cpu.system - before.cpu.user - before.cpu.system;
      const row = {
        clients, sent, ms: round(ms), rps: round(sent * 1000 / ms),
        mean: round(times.reduce((a, b) => a + b, 0) / sent), p95: percentile(0.95), p99: percentile(0.99),
        errors, errorPercent: round(errors * 100 / sent),
        cpuPercentOfOneCore: round(cpu / ((after.now - before.now) * 10)),
        peakRssMiB: round(after.peak / 1024 ** 2),
      };
      rows.push(row);
      if (row.p99 > 2000 || errors / sent > 0.01 || errors >= 25) break;
      await pause(750);
    }
    console.log(JSON.stringify(rows, null, 2));
  } finally {
    if (server.connected) server.disconnect();
  }
}

