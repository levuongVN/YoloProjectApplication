import { readFile, writeFile } from "node:fs/promises";
import { chromium, firefox, webkit } from "@playwright/test";
import { createServer } from "vite";

const [output] = process.argv.slice(2);
const fixtureUrl = new URL("../../docs/test-evidence/phase-7.2.1/fixture-manifest.json", import.meta.url);
const rows = JSON.parse(await readFile(fixtureUrl, "utf8"));
const repository = new URL("../../", import.meta.url);
const server = await createServer({ server: { host: "127.0.0.1", port: 5189, strictPort: true } });
const engines = {};
try {
  await server.listen();
  for (const engine of [chromium, firefox, webkit]) {
    const browser = await engine.launch();
    const cases = [];
    try {
      const page = await browser.newPage();
      await page.goto("http://127.0.0.1:5189/");
      for (const row of rows) {
        const bytes = await readFile(new URL(row.path, repository));
        const mime = row.path.endsWith(".png") ? "image/png" : "image/jpeg";
        const sample = await page.evaluate(async (uri) => {
          const { assessImageQuality } = await import("/src/features/prediction/imageQuality.ts");
          const image = new Image();
          image.src = uri;
          await image.decode();
          const durations = [];
          let result;
          for (let repeat = 0; repeat < 12; repeat++) {
            const start = performance.now();
            result = assessImageQuality(image);
            durations.push(performance.now() - start);
          }
          return { ...result, width: image.naturalWidth, height: image.naturalHeight, durationMs: durations };
        }, `data:${mime};base64,${bytes.toString("base64")}`);
        cases.push({ fixture: row.path, subject: row.subject, ...sample });
      }
      engines[engine.name()] = { version: browser.version(), cases };
    } finally {
      await browser.close();
    }
  }
  await writeFile(output, JSON.stringify(engines, null, 2) + "\n");
} finally {
  await server.close();
}
