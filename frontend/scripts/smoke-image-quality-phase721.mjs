import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { chromium, expect } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { cleanFixtureUser, fixtureUser } from "./phase41-fixtures.mjs";

const [screens, output] = process.argv.slice(2);
const origin = "http://127.0.0.1:5196";
const api = origin + "/api";
assert.equal(process.env.PHASE41_DB_PORT, "55402");
assert.equal(process.env.VITE_SUPABASE_URL, "http://127.0.0.1:55401");
const health = await fetch(api + "/health/ready");
assert.equal(health.status, 200);
const status = await health.json();
assert.equal(status.modelReady, true);
assert.equal(status.model.version, "fp32-500087cc5768");
await mkdir(screens, { recursive: true });

const browser = await chromium.launch();
let owner;
try {
  const page = await browser.newPage({ baseURL: origin, viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce" });
  for (const [name, width, height] of [["desktop", 1440, 1000], ["mobile", 390, 844]]) {
    await page.setViewportSize({ width, height });
    await page.goto("/nhan-dien");
    await page.getByRole("button", { name: "Chọn mẫu Ảnh mờ" }).click();
    await expect(page.getByText("Lưu ý về chất lượng ảnh")).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `${screens}/after-${name}.jpg`, fullPage: true, quality: 84 });
  }

  const before = await readFile(new URL("../src/assets/photos/late.jpg", import.meta.url));
  const data = await page.evaluate(async (source) => {
    const image = new Image();
    image.src = source;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = 3800;
    canvas.height = Math.round(canvas.width * image.naturalHeight / image.naturalWidth);
    canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", .98).split(",")[1];
  }, `data:image/jpeg;base64,${before.toString("base64")}`);
  const landscape = Buffer.from(data, "base64");
  const orientation6 = Buffer.from("ffe100224578696600004d4d002a00000008000101120003000000010006000000000000", "hex");
  const source = Buffer.concat([landscape.subarray(0, 2), orientation6, landscape.subarray(2), Buffer.alloc(5 * 1024 ** 2)]);
  await page.getByLabel("Ảnh từ camera").setInputFiles({ name: "mobile-camera.jpg", mimeType: "image/jpeg", buffer: source });
  await expect(page.getByText("Đã tối ưu JPEG trên thiết bị.")).toBeVisible();
  const preview = page.getByRole("img", { name: "Ảnh lá cà chua đã chọn" });
  await expect.poll(() => preview.evaluate((image) => image.naturalHeight)).toBe(2560);
  const prepared = await preview.evaluate(async (image) => {
    const file = await fetch(image.src).then((response) => response.blob());
    return await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve({ data: reader.result.split(",")[1], width: image.naturalWidth, height: image.naturalHeight });
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  });
  const sent = Buffer.from(prepared.data, "base64");
  assert.ok(sent.length < 5 * 1024 ** 2 && !sent.equals(source));
  const requestCount = [];
  page.on("request", (request) => {
    if (request.method() === "POST" && request.url() === api + "/predictions") requestCount.push(request);
  });
  const pending = page.waitForResponse((response) => response.url() === api + "/predictions" && response.request().method() === "POST");
  await page.getByRole("button", { name: "Bắt đầu nhận diện" }).click();
  const response = await pending;
  assert.equal(response.status(), 200);
  const result = await response.json();
  assert.equal(result.mode, "model");
  assert.ok(result.receipt && result.detections.length > 0);
  assert.deepEqual([result.imageWidth, result.imageHeight], [prepared.width, prepared.height]);
  const overlay = page.locator("[data-detection-overlay]");
  await expect(overlay.locator("[data-detection-index]")).toHaveCount(result.detections.length);
  let error;
  await expect.poll(async () => {
    error = await overlay.evaluate((svg, box) => {
      const image = svg.parentElement.querySelector("img");
      const bounds = image.getBoundingClientRect();
      if (!image.naturalWidth || !image.naturalHeight) return Number.MAX_VALUE;
      const scale = Math.min(bounds.width / image.naturalWidth, bounds.height / image.naturalHeight);
      const width = image.naturalWidth * scale;
      const height = image.naturalHeight * scale;
      const left = bounds.left + (bounds.width - width) / 2;
      const top = bounds.top + (bounds.height - height) / 2;
      const region = svg.querySelector('[data-detection-index="0"] rect').getBoundingClientRect();
      return Math.max(Math.abs(region.left - left - box[0] * width),
        Math.abs(region.top - top - box[1] * height),
        Math.abs(region.width - (box[2] - box[0]) * width),
        Math.abs(region.height - (box[3] - box[1]) * height));
    }, result.detections[0].box);
    return error;
  }).toBeLessThan(1);
  await page.screenshot({ path: `${screens}/onnx-camera-result.jpg`, fullPage: true, quality: 84 });

  owner = await fixtureUser();
  await page.getByRole("button", { name: "Lưu kết quả" }).click();
  await page.getByLabel("Email", { exact: true }).fill(owner.email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(owner.password);
  await page.locator("form").getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await page.waitForURL("**/ket-qua");
  const pendingSave = page.waitForResponse((reply) => reply.url() === api + "/predictions/save");
  await page.getByRole("button", { name: "Lưu kết quả" }).click();
  const saved = await pendingSave;
  assert.equal(saved.status(), 200);
  assert.equal(requestCount.length, 1);
  const { id } = await saved.json();

  const auth = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    { auth: { persistSession: false, autoRefreshToken: false } });
  const login = await auth.auth.signInWithPassword({ email: owner.email, password: owner.password });
  assert.equal(login.error, null);
  const headers = { Authorization: `Bearer ${login.data.session.access_token}` };
  const report = await fetch(`${api}/predictions/${id}/report`, { headers });
  assert.equal(report.status, 200);
  assert.deepEqual((await report.json()).result.detections, result.detections);
  const signed = await fetch(`${api}/predictions/${id}/image`, { headers });
  assert.equal(signed.status, 200);
  const stored = await fetch((await signed.json()).url);
  assert.equal(stored.status, 200);
  // The successful receipt claim verifies that predict and save had the same bytes.
  // Comparing Storage with the browser preview extends that check to the whole flow.
  assert.deepEqual(Buffer.from(await stored.arrayBuffer()), sent);
  await writeFile(output, JSON.stringify({
    runtime: "Docker Nginx and real ONNX / isolated local Supabase",
    model: result.model, inputBytes: source.length, normalizedBytes: sent.length,
    orientation: "EXIF 6 baked into pixels", dimensions: [prepared.width, prepared.height],
    normalizedSha256: createHash("sha256").update(sent).digest("hex"),
    responseStatus: response.status(), saveStatus: saved.status(), reportStatus: report.status,
    privateObjectStatus: stored.status, boxes: result.detections.length, highestOverlayErrorPx: error,
    inferenceRequests: requestCount.length,
    samePreviewInferenceReceiptSaveAndStorageBytes: true,
  }, null, 2) + "\n");
} finally {
  await browser.close();
  if (owner) await cleanFixtureUser(owner);
}
