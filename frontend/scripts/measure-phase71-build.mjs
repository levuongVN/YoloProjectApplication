import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";

const [before, after, output] = process.argv.slice(2);
for (const origin of [before, after]) assert.equal(new URL(origin).hostname, "127.0.0.1");
const browser = await chromium.launch();
try {
  const result = {};
  for (const [version, origin] of [["before", before], ["after", after]]) {
    result[version] = [];
    for (let sample = 0; sample < 5; sample += 1) {
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
      await context.addInitScript(() => {
        window.phase71Performance = { lcpMs: null, cls: 0 };
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) window.phase71Performance.lcpMs = entry.startTime;
        }).observe({ type: "largest-contentful-paint", buffered: true });
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (!entry.hadRecentInput) window.phase71Performance.cls += entry.value;
          }
        }).observe({ type: "layout-shift", buffered: true });
      });
      try {
        const page = await context.newPage();
        await page.goto(origin, { waitUntil: "networkidle" });
        await page.evaluate(() => document.fonts.ready);
        await page.getByRole("main").getByRole("heading", { level: 1 }).waitFor();
        result[version].push(await page.evaluate(() => {
          const resources = performance.getEntriesByType("resource");
          const js = resources.filter((entry) => new URL(entry.name).pathname.endsWith(".js"));
          return {
            lcpMs: window.phase71Performance.lcpMs,
            cls: window.phase71Performance.cls,
            jsDecodedBytes: js.reduce((sum, entry) => sum + entry.decodedBodySize, 0),
            jsRequests: js.map((entry) => new URL(entry.name).pathname),
          };
        }));
      } finally {
        await context.close();
      }
    }
  }
  await writeFile(output, JSON.stringify({ viewport: "1440×900", browser: browser.version(), ...result }, null, 2) + "\n");
} finally {
  await browser.close();
}
