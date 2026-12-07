import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { chromium, firefox, webkit, expect } from "@playwright/test";
import { cleanFixtureUser, fixtureUser, sql, uuid } from "./phase41-fixtures.mjs";

const [image, output] = process.argv.slice(2);
assert.equal(process.env.PHASE41_DB_PORT, "55402");
assert.equal(process.env.VITE_SUPABASE_URL, "http://127.0.0.1:55401");
const evidence = [];
const base = "http://127.0.0.1:5196";

async function login(page, user) {
  await page.getByLabel("Email", { exact: true }).fill(user.email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(user.password);
  await page.locator("form").getByRole("button", { name: "Đăng nhập", exact: true }).click();
}

async function alignment(scope, response) {
  const overlay = scope.locator("[data-detection-overlay]");
  await expect(overlay.locator("[data-detection-index]")).toHaveCount(response.detections.length);
  return overlay.evaluate(async (svg, box) => {
    const img = svg.parentElement.querySelector("img");
    await img.decode();
    const viewport = img.getBoundingClientRect();
    const ratio = Math.min(viewport.width / img.naturalWidth, viewport.height / img.naturalHeight);
    const width = img.naturalWidth * ratio;
    const height = img.naturalHeight * ratio;
    const shape = svg.querySelector('[data-detection-index="0"] rect');
    // Compare the rectangle geometry without the painted outline.
    const rect = shape.getBBox();
    const matrix = shape.getScreenCTM();
    const topLeft = new DOMPoint(rect.x, rect.y).matrixTransform(matrix);
    const bottomRight = new DOMPoint(rect.x + rect.width, rect.y + rect.height).matrixTransform(matrix);
    const [x1, y1, x2, y2] = box;
    return Math.max(Math.abs(topLeft.x - (viewport.left + (viewport.width - width) / 2 + x1 * width)),
      Math.abs(topLeft.y - (viewport.top + (viewport.height - height) / 2 + y1 * height)),
      Math.abs(bottomRight.x - topLeft.x - (x2 - x1) * width),
      Math.abs(bottomRight.y - topLeft.y - (y2 - y1) * height));
  }, response.detections[0].box);
}

async function actionGeometry(locator) {
  return locator.evaluate((element) => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext("2d");
    const luminance = (color) => {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 1, 1);
      const channels = [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3).map((byte) => {
        const value = byte / 255;
        return value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4;
      });
      return .2126 * channels[0] + .7152 * channels[1] + .0722 * channels[2];
    };
    const style = getComputedStyle(element);
    const colors = [luminance(style.color), luminance(style.backgroundColor)].sort((a, b) => b - a);
    const rect = element.getBoundingClientRect();
    return { buttonWidth: rect.width, buttonHeight: rect.height, contrastRatio: (colors[0] + .05) / (colors[1] + .05) };
  });
}

for (const engine of [chromium, firefox, webkit]) {
  const result = { engine: engine.name(), status: "FAIL", assertions: [] };
  evidence.push(result);
  const fixtures = [];
  let browser;
  let page;
  let stage = "launch";
  try {
    browser = await engine.launch();
    result.version = browser.version();
    page = await browser.newPage({ baseURL: base, reducedMotion: "reduce", viewport: { width: 390, height: 844 } });
    const user = await fixtureUser();
    fixtures.push(user);
    const admin = await fixtureUser();
    fixtures.push(admin);
    sql(`update public.profiles set role='admin' where id=${uuid(admin.id)}`);
    await page.goto("/");
    // WebKit's platform keyboard setting may omit links from Tab order. Check focus/activation explicitly.
    const skip = page.getByRole("link", { name: "Bỏ qua điều hướng" });
    if (engine === webkit) await skip.focus();
    else await page.keyboard.press("Tab");
    await expect(skip).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("main")).toBeFocused();
    result.assertions.push("skip link activation and main focus");

    stage = "user-login";
    await page.goto("/dang-nhap");
    await login(page, user);
    await page.waitForURL("**/ho-so");
    stage = "detect";
    await page.goto("/nhan-dien");
    await page.locator('input[type="file"]').first().setInputFiles(image);
    const submit = page.getByRole("button", { name: "Bắt đầu nhận diện", exact: true });
    await expect(submit).toBeEnabled();
    const geometry = await actionGeometry(submit);
    result.geometry = geometry;
    assert.ok(geometry.buttonWidth >= 44 && geometry.buttonHeight >= 44);
    assert.ok(geometry.contrastRatio >= 4.5);
    const received = page.waitForResponse((res) => res.request().method() === "POST" && res.url().endsWith("/api/predictions"));
    await submit.click();
    const response = await received;
    assert.equal(response.status(), 200);
    const detection = await response.json();
    assert.equal(detection.mode, "model");
    assert.equal(detection.detections.length, 5);
    const error = await alignment(page, detection);
    result.overlayErrorPx = error;
    assert.ok(error < 1.5, `Result overlay geometry drift ${error}px`);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
    const opener = page.getByRole("button", { name: "Xem ảnh mở rộng" });
    await opener.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    assert.ok(await alignment(dialog, detection) < 1.5, "Expanded Viewer overlay geometry");
    await dialog.getByRole("button", { name: "Phóng to ảnh" }).click();
    assert.ok(await alignment(dialog, detection) < 1.5, "Zoomed Viewer overlay geometry");
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(opener).toBeFocused();
    result.assertions.push("real ONNX upload, mobile overflow, action contrast and target, zoom overlay and focus return");

    stage = "save";
    const saving = page.waitForResponse((res) => res.url().endsWith("/api/predictions/save"));
    await page.getByRole("button", { name: "Lưu kết quả" }).click();
    const saved = await saving;
    assert.equal(saved.status(), 200);
    const { id } = await saved.json();
    stage = "history";
    await page.goto("/lich-su");
    await page.getByRole("link", { name: "Xem chi tiết" }).click();
    await page.waitForURL(`**/lich-su/${id}`);
    await expect(page.locator("[data-detection-index]")).toHaveCount(5);
    stage = "verify user denial";
    await page.goto("/admin");
    await expect(page.getByRole("heading", { name: /403/ })).toBeVisible();
    await page.getByRole("link", { name: "Về trang chủ" }).click();
    await page.getByRole("button", { name: "Tùy chọn tài khoản" }).click();
    stage = "logout";
    await page.getByRole("menuitem", { name: "Đăng xuất" }).click();
    await expect(page.getByRole("button", { name: "Tùy chọn tài khoản" })).toHaveCount(0);
    await page.goto("/admin");
    stage = "admin-login";
    await page.waitForURL("**/dang-nhap");
    await login(page, admin);
    await expect(page.getByRole("heading", { name: "Tổng quan quản trị" })).toBeVisible();
    await page.goto("/lich-su");
    await expect(page.getByRole("heading", { name: "Chưa có kết quả đã lưu" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Xem chi tiết" })).toHaveCount(0);
    result.assertions.push("sign-in and authenticated save, history overlay, user Admin denial, account-switch privacy, Admin access");
    result.status = "PASS";
  } catch (error) {
    result.stage = stage;
    result.route = page ? new URL(page.url()).pathname : null;
    result.reason = String(error.message).split("\n")[0];
  } finally {
    await browser?.close();
    for (const user of fixtures) {
      sql(`delete from tomatocare_private.prediction_receipts where user_id=${uuid(user.id)}`);
      await cleanFixtureUser(user);
    }
  }
}
await writeFile(output, JSON.stringify({ evidence }, null, 2) + "\n");
assert.ok(evidence.every((result) => result.status === "PASS"), "At least one engine did not pass");
