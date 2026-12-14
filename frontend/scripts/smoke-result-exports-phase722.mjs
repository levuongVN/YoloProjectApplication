import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { chromium, expect } from "@playwright/test";
import { cleanFixtureUser, fixturePrediction, fixtureUser, sql, uuid } from "./phase41-fixtures.mjs";

const [out, screens, evidence] = process.argv.slice(2);
assert.equal(process.env.PHASE41_DB_PORT, "55402");
assert.equal(process.env.VITE_SUPABASE_URL, "http://127.0.0.1:55401");
const origin = "http://127.0.0.1:5196";
const model = await fetch(origin + "/api/health/ready").then((response) => response.json());
assert.equal(model.modelReady, true);
assert.equal(model.model.version, "fp32-500087cc5768");
for (const path of [out, screens]) await mkdir(path, { recursive: true });
const browser = await chromium.launch();
let account;
let syntheticModel;
try {
  const page = await browser.newPage({ baseURL: origin, viewport: { width: 1440, height: 1000 } });
  page.setDefaultTimeout(15000);
  const samples = [];
  async function download(label, file) {
    const menu = page.getByRole("button", { name: "Tải kết quả" });
    await menu.click();
    const start = performance.now();
    const promise = page.waitForEvent("download");
    await page.getByRole("menuitem", { name: label, exact: true }).click();
    const item = await promise;
    const ms = performance.now() - start;
    await item.saveAs(join(out, file));
    return { ms: Math.round(ms), bytes: (await readFile(join(out, file))).length };
  }

  for (const [name, fixture, valid] of [
    ["single", "../../docs/test-evidence/phase-7.2.1/fixtures/low-resolution.jpg", (result) => result.detections.length === 1],
    ["no-detection", "../../docs/test-evidence/phase-7.2.1/fixtures/black.png", (result) => !result.detections.length],
    ["healthy", "../src/assets/photos/healthy.jpg", (result) => result.detections.some((box) => box.className === "healthy")],
    ["many-regions", "../src/assets/photos/curl.jpg", (result) => result.detections.length >= 7],
    ["portrait-exif", "../src/assets/photos/late.jpg", (result) => result.imageHeight > result.imageWidth],
    ["multiple", "../src/assets/photos/late.jpg", (result) => new Set(result.detections.map((box) => box.className)).size > 1],
  ]) {
    const original = await readFile(new URL(fixture, import.meta.url));
    const orientation6 = Buffer.from("ffe100224578696600004d4d002a00000008000101120003000000010006000000000000", "hex");
    const file = name === "portrait-exif" ? Buffer.concat([original.subarray(0, 2), orientation6, original.subarray(2)]) : original;
    await page.goto("/nhan-dien");
    await page.getByLabel("Ảnh từ thiết bị").setInputFiles({ name: fixture.split("/").at(-1),
      mimeType: fixture.endsWith(".png") ? "image/png" : "image/jpeg", buffer: file });
    const pending = page.waitForResponse((response) => response.url() === origin + "/api/predictions" && response.request().method() === "POST");
    await page.getByRole("button", { name: "Bắt đầu nhận diện" }).click();
    const response = await pending;
    assert.equal(response.status(), 200);
    const result = await response.json();
    assert.equal(result.mode, "model");
    assert.ok(valid(result));
    const pdf = await download("Tải báo cáo PDF", `${name}.pdf`);
    samples.push({ name, boxes: result.detections.length, modelInferenceMs: result.inferenceTimeMs, pdf });
    if (name === "multiple") {
      const overlay = await download("Tải ảnh có toàn bộ khung", "annotated.jpg");
      assert.ok(overlay.bytes > 0);
      await download("Tải ảnh dùng để nhận diện", "inference-input.jpg");
      assert.deepEqual(await readFile(join(out, "inference-input.jpg")), file);
      samples.at(-1).overlay = overlay;
      await page.getByRole("group", { name: "Lọc vùng theo lớp" }).getByRole("button").nth(1).click();
      samples.at(-1).filteredOverlay = await download("Tải ảnh theo lớp đang lọc", "annotated-filtered.jpg");
      assert.notDeepEqual(await readFile(join(out, "annotated.jpg")), await readFile(join(out, "annotated-filtered.jpg")));
      await page.getByRole("button", { name: "Tải kết quả" }).click();
      await page.screenshot({ path: join(screens, "exports-desktop.jpg") });
      await page.keyboard.press("Escape");
      await page.setViewportSize({ width: 390, height: 844 });
      await page.getByRole("button", { name: "Tải kết quả" }).click();
      await page.screenshot({ path: join(screens, "exports-mobile.jpg") });
      await page.keyboard.press("Escape");
    }
  }

  account = await fixtureUser();
  await page.getByRole("button", { name: "Lưu kết quả" }).click();
  await page.getByLabel("Email", { exact: true }).fill(account.email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(account.password);
  await page.locator("form").getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await page.waitForURL("**/ket-qua");
  const pendingSave = page.waitForResponse((response) => response.url() === origin + "/api/predictions/save");
  await page.getByRole("button", { name: "Lưu kết quả" }).click();
  const saved = await pendingSave;
  assert.equal(saved.status(), 200);
  const { id } = await saved.json();
  await page.goto(`/lich-su/${id}`);
  let expiredLinks = 0;
  await page.route("**/storage/v1/object/sign/prediction-images/**", (route) => {
    if (route.request().resourceType() !== "fetch" || expiredLinks > 0) return route.continue();
    expiredLinks++;
    return route.fulfill({ status: 403, headers: { "access-control-allow-origin": origin },
      json: { message: "expired URL fixture" } });
  });
  const historicalPdf = await download("Tải báo cáo PDF", "saved-report-fixture.pdf");
  assert.equal(expiredLinks, 1);
  const dense = await fixturePrediction(account.id);
  syntheticModel = randomUUID();
  const regions = Array.from({ length: 300 }, (_, index) => {
    const x = .02 + (index % 20) * .044;
    const y = .02 + Math.floor(index / 20) * .054;
    return { ClassName: index % 2 ? "healthy" : "early_blight", Confidence: index % 2 ? .61 : .87,
      Box: [x, y, x + .10, y + .12], DisplayNameVi: index % 2 ? "Lá khỏe" : "Đốm vòng sớm" };
  });
  sql(`insert into public.ai_models (id, model_name, version, task_type)
       values (${uuid(syntheticModel)}, 'Fixture tổng hợp PDF', 'fixture-300', 'detection');
       update public.predictions set model_id = ${uuid(syntheticModel)}, detections = '${JSON.stringify(regions)}'::jsonb
       where id = ${uuid(dense.id)} and user_id = ${uuid(account.id)}`);
  await page.goto(`/lich-su/${dense.id}`);
  await expect(page.getByRole("button", { name: "Tải kết quả" })).toBeEnabled();
  await page.evaluate(() => {
    const native = CanvasRenderingContext2D.prototype.strokeRect;
    window.pdfStrokeCount = 0;
    CanvasRenderingContext2D.prototype.strokeRect = function (...args) {
      window.pdfStrokeCount++;
      native.apply(this, args);
    };
  });
  const devtools = await page.context().newCDPSession(page);
  const before = await devtools.send("Runtime.getHeapUsage");
  const densePdf = await download("Tải báo cáo PDF", "300-regions-synthetic.pdf");
  const after = await devtools.send("Runtime.getHeapUsage");
  const drawnBoxes = await page.evaluate(() => window.pdfStrokeCount);
  assert.equal(drawnBoxes, regions.length);
  await devtools.detach();
  await page.goto(`/lich-su/${id}`);
  const storageRoute = "**/storage/v1/object/sign/prediction-images/**";
  const selectedImage = (route) => route.request().resourceType() === "fetch";
  const menu = page.getByRole("button", { name: "Tải kết quả" });
  async function beginExport() {
    await menu.click();
    await page.getByRole("menuitem", { name: "Tải báo cáo PDF", exact: true }).click();
  }
  const failImage = (route) => selectedImage(route) ? route.fulfill({ status: 503,
    headers: { "access-control-allow-origin": origin } }) : route.fallback();
  await page.route(storageRoute, failImage);
  await beginExport();
  await expect(page.getByText("Không tải được ảnh riêng tư. Vui lòng thử lại.")).toBeVisible();
  await page.unroute(storageRoute, failImage);

  let downloadsAfterSignOut = 0;
  page.on("download", () => downloadsAfterSignOut++);
  let releaseImage;
  const holdImage = new Promise((resolve) => { releaseImage = resolve; });
  let markStarted;
  const imageRequested = new Promise((resolve) => { markStarted = resolve; });
  await page.route(storageRoute, async (route) => {
    if (!selectedImage(route)) return route.fallback();
    markStarted();
    await holdImage;
    await route.continue().catch(() => {});
  });
  let attemptedInference = 0;
  page.on("request", (request) => {
    if (request.url() === origin + "/api/predictions" && request.method() === "POST") attemptedInference++;
  });
  try {
    await beginExport();
    await imageRequested;
    await expect(page.getByRole("button", { name: "Đang xuất…" })).toBeDisabled();
    await page.getByRole("button", { name: "Tùy chọn tài khoản" }).click();
    await page.getByRole("menuitem", { name: "Đăng xuất" }).click();
    await page.waitForURL(origin + "/");
  } finally {
    releaseImage();
  }
  await page.unroute(storageRoute);
  assert.equal(downloadsAfterSignOut, 0);
  assert.equal(attemptedInference, 0);
  await writeFile(evidence, JSON.stringify({ model: model.model, samples, historicalPdf,
    denseFixture: { ...densePdf, regions: regions.length, drawnBoxes, synthetic: true,
      jsHeapBeforeBytes: before.usedSize, jsHeapAfterBytes: after.usedSize },
    verifiedGuestAndPrivateHistory: true, recoveredAfterExpiredSignedUrl: true, imageFetchFailureVisible: true,
    sameTabDuplicateDisabled: true, privateDownloadsAfterSignOut: downloadsAfterSignOut,
    inferenceCallsDuringHeldExport: attemptedInference }, null, 2) + "\n");
} finally {
  await browser.close();
  if (account) await cleanFixtureUser(account);
  if (syntheticModel) sql(`delete from public.ai_models where id = ${uuid(syntheticModel)} and version = 'fixture-300'`);
}
