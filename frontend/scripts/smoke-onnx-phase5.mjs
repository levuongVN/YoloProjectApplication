import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, expect } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { cleanFixtureUser, fixtureUser, sql, uuid } from "./phase41-fixtures.mjs";

const baseURL = process.env.PHASE4_UI_URL ?? "http://127.0.0.1:5186";
const api = process.env.PHASE5_API_URL ?? "http://127.0.0.1:5080/api";
for (const endpoint of [baseURL, api]) assert.ok(["127.0.0.1", "localhost"].includes(new URL(endpoint).hostname));

const health = await fetch(`${api}/health`).then((response) => response.json());
assert.equal(health.predictionMode, "onnx");
assert.equal(health.modelLoaded, true);
assert.equal(health.modelReady, true);
assert.equal(health.model.name, "YOLO26-M");
const out = process.env.PHASE5_SCREENSHOT_DIR ? resolve(process.env.PHASE5_SCREENSHOT_DIR)
  : fileURLToPath(new URL("../../docs/screenshots/phase-5/", import.meta.url));
await mkdir(out, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ baseURL, viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
page.setDefaultTimeout(15_000);
const users = [];
const requests = [];
page.on("request", (request) => {
  if (request.method() === "POST" && request.url() === `${api}/predictions`) requests.push(request);
});

async function capture(name, fullPage = true) {
  await expect(page.locator("[data-sonner-toast]")).toHaveCount(0, { timeout: 8500 });
  await page.evaluate(async () => {
    await document.fonts.ready;
    const images = [...document.images];
    images.forEach((image) => { image.loading = "eager"; });
    await Promise.all(images.map((image) => image.decode().catch(() => {})));
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    window.scrollTo(0, 0);
  });
  await page.screenshot({ path: `${out}/${name}.jpg`, fullPage, quality: 84, animations: "disabled" });
}

async function captureResult(name) {
  await page.locator("[data-detection-overlay]").waitFor();
  await capture(name);
}

async function infer(sample) {
  const pending = page.waitForResponse((response) => response.request().method() === "POST" &&
    response.url() === `${api}/predictions`);
  if (typeof sample === "string") {
    await page.getByRole("button", { name: `Chọn mẫu ${sample}`, exact: true }).click();
  } else {
    await page.locator('input[type="file"]').first().setInputFiles(sample.path);
  }
  await page.getByRole("button", { name: "Bắt đầu nhận diện", exact: true }).click();
  const response = await pending;
  assert.equal(response.status(), 200);
  const prediction = await response.json();
  assert.equal(prediction.mode, "model");
  assert.deepEqual(prediction.model, health.model);
  assert.ok(prediction.receipt);
  await expect(page.getByRole("heading", { name: "Kết quả nhận diện", exact: true })).toBeVisible();
  return prediction;
}

async function checkAlignment(result) {
  const overlay = page.locator("[data-detection-overlay]");
  await expect(overlay.locator("[data-detection-index]")).toHaveCount(result.detections.length);
  const delta = await overlay.evaluate((svg, model) => {
    const canvas = svg.getBoundingClientRect();
    const image = svg.parentElement.querySelector("img");
    const imageRect = image.getBoundingClientRect();
    const item = svg.querySelector('[data-detection-index="0"] rect');
    const observed = item.getBoundingClientRect();
    const scale = Math.min(imageRect.width / image.naturalWidth, imageRect.height / image.naturalHeight);
    const left = imageRect.left + (imageRect.width - image.naturalWidth * scale) / 2;
    const top = imageRect.top + (imageRect.height - image.naturalHeight * scale) / 2;
    const [x1, y1, x2, y2] = model.detections[0].box;
    return Math.max(Math.abs(canvas.left - imageRect.left), Math.abs(canvas.top - imageRect.top),
      Math.abs(model.imageWidth - image.naturalWidth), Math.abs(model.imageHeight - image.naturalHeight),
      Math.abs(observed.left - left - x1 * image.naturalWidth * scale),
      Math.abs(observed.top - top - y1 * image.naturalHeight * scale),
      Math.abs(observed.width - (x2 - x1) * image.naturalWidth * scale),
      Math.abs(observed.height - (y2 - y1) * image.naturalHeight * scale));
  }, result);
  assert.ok(delta < 0.75, `image/overlay delta: ${delta} px`);
}

async function token(user) {
  const auth = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await auth.auth.signInWithPassword({ email: user.email, password: user.password });
  assert.equal(error, null);
  return { Authorization: `Bearer ${data.session.access_token}` };
}

try {
  for (let index = 0; index < 3; index++) users.push(await fixtureUser());
  const [owner, other, admin] = users;
  sql(`update public.profiles set role='admin' where id=${uuid(admin.id)}`);
  await page.goto("/");
  await expect(page.getByText("YOLO26-M đang sẵn sàng phát hiện vùng trên ảnh qua API.")).toBeVisible();
  await capture("home");
  await page.goto("/thu-vien-benh");
  for (const [name, author, caption] of [
    ["Sâu vẽ bùa", "N3v3rl4nd"], ["Bệnh mốc lá", "Goldlocki"],
    ["Bệnh khảm lá", "PlantVillage", "Ảnh lá từ bộ dữ liệu PlantVillage"],
    ["Nhện đỏ", "Aleksey Gnilenkov", "Ảnh cận cảnh nhện đỏ hai chấm"],
  ]) {
    await page.getByRole("button", { name: `Xem chi tiết ${name}`, exact: true }).click();
    const dialog = page.getByRole("dialog");
    const image = dialog.getByRole("img", { name: `Ảnh tham khảo: ${name}`, exact: true });
    await expect(image).toBeVisible();
    await expect.poll(() => image.evaluate((element) => element.naturalWidth)).toBeGreaterThan(0);
    await expect(dialog.getByRole("link", { name: new RegExp(author) })).toBeVisible();
    if (caption) await expect(dialog.getByText(caption, { exact: false })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
  }
  await page.goto("/nhan-dien");
  await expect(page.getByText("YOLO26-M · Phát hiện vùng trên ảnh qua ONNX Runtime")).toBeVisible();
  await expect(page.getByLabel("Kịch bản mô phỏng")).toHaveCount(0);
  await capture("detect");

  const disease = await infer("Đốm vòng");
  assert.deepEqual([...new Set(disease.detections.map((item) => item.classId))], [0]);
  await checkAlignment(disease);
  await captureResult("disease");

  await page.goto("/nhan-dien");
  const healthy = await infer("Lá khỏe mạnh");
  assert.ok(healthy.detections.length > 1 && healthy.detections.every((item) => item.classId === 1));
  await captureResult("healthy");

  await page.goto("/nhan-dien");
  const curl = await infer({ path: fileURLToPath(new URL("../src/assets/photos/curl.jpg", import.meta.url)) });
  assert.ok(curl.detections.length > 5 && curl.detections.every((item) => item.classId === 8));
  await captureResult("multiple-boxes");

  await page.goto("/nhan-dien");
  const empty = await infer("Ảnh mờ");
  assert.deepEqual([empty.prediction, empty.disease, empty.detections, empty.topPredictions], [null, null, [], []]);
  await expect(page.getByRole("heading", { name: "Chưa phát hiện vùng phù hợp" })).toBeVisible();
  await expect(page.locator("[data-detection-overlay]")).toHaveCount(0);
  await capture("no-detection");

  await page.goto("/nhan-dien");
  const mixed = await infer("Mốc sương");
  assert.deepEqual(mixed.detections.map((item) => item.classId).sort(), [1, 2]);
  assert.equal(mixed.prediction.className, "late_blight");
  await checkAlignment(mixed);
  await captureResult("multiple-classes");
  await page.getByRole("button", { name: "Phóng to ảnh" }).click();
  await expect(page.getByRole("button", { name: "Đặt lại tỉ lệ ảnh" })).toHaveText("125%");
  await captureResult("zoom");
  await checkAlignment(mixed);
  const viewport = page.getByRole("group", { name: "Vùng ảnh có thể cuộn khi phóng to" });
  assert.equal(await viewport.evaluate((frame) => {
    const before = frame.scrollLeft;
    frame.scrollBy(24, 0);
    return frame.scrollLeft > before;
  }), true);
  await checkAlignment(mixed);
  await page.getByRole("button", { name: "Đặt lại tỉ lệ ảnh" }).click();
  const toggle = page.getByRole("button", { name: "Hiện khung phát hiện" });
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator("[data-detection-overlay]")).toHaveCount(0);
  await capture("boxes-hidden");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await checkAlignment(mixed);
  const regions = page.getByRole("region", { name: "Các vùng phát hiện" });
  const classFilters = regions.getByRole("group", { name: "Lọc vùng theo lớp" });
  await classFilters.getByRole("button", { name: /Lá khỏe/ }).click();
  await expect(page.locator("[data-detection-overlay] [data-detection-index]")).toHaveCount(1);
  await expect(regions.getByRole("list")).toContainText("Lá khỏe");
  await expect(regions.getByRole("list")).not.toContainText("Bệnh mốc sương");
  await expect(page.getByRole("heading", { name: /Kiến thức · Lá khỏe/ })).toBeVisible();
  const healthyRegion = regions.getByRole("list").getByRole("button", { name: /Lá khỏe/ });
  await healthyRegion.focus();
  await page.keyboard.press("Enter");
  await expect(healthyRegion).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("heading", { name: /Kiến thức · Lá khỏe/ })).toBeVisible();
  await expect(page.locator('[data-detection-index][data-selected="true"]')).toHaveCount(1);
  await classFilters.getByRole("button", { name: /Tất cả/ }).click();
  await checkAlignment(mixed);
  await captureResult("selected-region");

  await page.setViewportSize({ width: 390, height: 844 });
  await checkAlignment(mixed);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
  await captureResult("mobile");
  await page.setViewportSize({ width: 1440, height: 900 });

  const guest = await page.request.get(`${api}/predictions`);
  assert.equal(guest.status(), 401);
  await page.getByRole("button", { name: "Lưu kết quả" }).click();
  await page.getByLabel("Email", { exact: true }).fill(owner.email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(owner.password);
  await page.locator("form").getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await page.waitForURL("**/ket-qua");
  const pendingSave = page.waitForResponse((response) => response.url() === `${api}/predictions/save`);
  await page.getByRole("button", { name: "Lưu kết quả" }).click();
  const saved = await pendingSave;
  assert.equal(saved.status(), 200);
  const { id } = await saved.json();
  await expect(page.getByText("Kết quả đã có trong lịch sử.")).toBeVisible();
  assert.equal(requests.length, 5, "saving after sign-in must not request inference again");
  await captureResult("save-result");

  await page.goto("/lich-su");
  await expect(page.getByText(health.model.version)).toBeVisible();
  const historyClass = page.getByLabel("Lớp nhận diện");
  await historyClass.selectOption({ label: "Lá khỏe mạnh" });
  const healthyId = await historyClass.inputValue();
  const filterPending = page.waitForResponse((response) => {
    const url = new URL(response.url());
    return url.pathname === "/api/predictions" && url.searchParams.has("diseaseId");
  });
  await page.getByRole("button", { name: "Áp dụng bộ lọc" }).click();
  const filtered = await (await filterPending).json();
  assert.equal(filtered.total, 1);
  assert.equal(filtered.items[0].predictedClass, "late_blight");
  await capture("history");
  const reportPending = page.waitForResponse((response) => response.url() === `${api}/predictions/${id}/report`);
  await page.getByRole("link", { name: "Xem chi tiết" }).click();
  const report = await (await reportPending).json();
  assert.deepEqual(report.result.detections, mixed.detections);
  assert.deepEqual([report.result.imageWidth, report.result.imageHeight, report.result.mode, report.result.model],
    [mixed.imageWidth, mixed.imageHeight, "model", mixed.model]);
  await checkAlignment(report.result);
  await captureResult("history-detail");

  await page.getByRole("button", { name: "Chưa chính xác" }).click();
  await page.getByLabel("Ghi chú phản hồi").fill("Dữ liệu phản hồi thử nghiệm.");
  const combo = page.getByRole("combobox", { name: /Bệnh đề xuất/ });
  await combo.fill("leaf mold");
  await combo.press("ArrowDown");
  await combo.press("Enter");
  await expect(combo).toHaveValue("Bệnh mốc lá");
  await page.getByRole("button", { name: "Gửi phản hồi", exact: true }).click();
  await expect(page.getByText("Đã lưu phản hồi.")).toBeVisible();
  await captureResult("feedback");

  const otherHeaders = await token(other);
  const adminHeaders = await token(admin);
  const ownerHeaders = await token(owner);
  const foreignHistory = await fetch(`${api}/predictions?diseaseId=${encodeURIComponent(healthyId)}`, { headers: otherHeaders });
  assert.equal(foreignHistory.status, 200);
  assert.equal((await foreignHistory.json()).total, 0);
  const imageReply = await fetch(`${api}/predictions/${id}/image`, { headers: ownerHeaders });
  assert.equal(imageReply.status, 200);
  const imageInfo = await imageReply.json();
  assert.equal(imageInfo.expiresIn, 120);
  assert.equal(new URL(imageInfo.url).origin, new URL(process.env.VITE_SUPABASE_URL).origin);
  const storedImage = await fetch(imageInfo.url);
  assert.equal(storedImage.status, 200);
  const originalBytes = await readFile(new URL("../src/assets/photos/late.jpg", import.meta.url));
  const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
  assert.equal(sha256(Buffer.from(await storedImage.arrayBuffer())), sha256(originalBytes));
  for (const suffix of ["", "/report", "/image"]) {
    assert.equal((await fetch(`${api}/predictions/${id}${suffix}`, { headers: otherHeaders })).status, 404);
  }
  assert.equal((await fetch(`${api}/predictions/${id}`, { headers: adminHeaders })).status, 200);
  assert.equal((await fetch(`${api}/predictions/${id}/report`, { headers: adminHeaders })).status, 404);
  assert.equal((await fetch(`${api}/predictions/${id}/image`, { headers: adminHeaders })).status, 404);

  await page.goto("/lich-su");
  await page.getByRole("button", { name: "Xóa kết quả", exact: true }).click();
  await page.getByRole("button", { name: "Xác nhận xóa", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Chưa có kết quả đã lưu" })).toBeVisible();
  assert.equal((await fetch(`${api}/predictions/${id}/report`, { headers: ownerHeaders })).status, 404);
  assert.equal(sql(`select count(*) from storage.objects where bucket_id='prediction-images' and name like '%' || ${uuid(id)}::text || '/%'`), "0");
  assert.equal(requests.length, 5);

  if (process.env.PHASE5_EXIF_IMAGE) {
    await page.goto("/nhan-dien");
    const oriented = await infer({ path: process.env.PHASE5_EXIF_IMAGE });
    assert.ok(oriented.detections.length > 0 && oriented.imageHeight > oriented.imageWidth);
    await checkAlignment(oriented);
  }
  if (process.env.PHASE5_ANIMATED_WEBP) {
    for (const [bytes, type, status] of [
      [Buffer.from("broken JPEG"), "image/jpeg", 400],
      [await readFile(process.env.PHASE5_ANIMATED_WEBP), "image/webp", 400],
      [Buffer.alloc(5 * 1024 * 1024 + 1), "image/png", 413],
    ]) {
      const body = new FormData();
      body.set("image", new Blob([bytes], { type }), "validation-fixture");
      assert.equal((await fetch(`${api}/predictions`, { method: "POST", body })).status, status);
    }
  }
  console.log("ONNX browser smoke passed: four attributed photos, grouped boxes and pan, secondary-class history, save, isolation, feedback and deletion.");
} finally {
  await browser.close();
  for (const user of users) await cleanFixtureUser(user);
}
