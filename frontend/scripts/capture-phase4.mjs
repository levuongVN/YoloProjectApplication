import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium, expect } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

const baseURL = process.env.PHASE4_UI_URL ?? "http://127.0.0.1:5173";
const { VITE_SUPABASE_URL: url, Supabase__SecretKey: secret } = process.env;
assert.ok(url && secret);
for (const host of [baseURL, url]) assert.ok(["127.0.0.1", "localhost", "[::1]"].includes(new URL(host).hostname));
const auth = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
const email = `preview-${randomUUID().slice(0, 8)}@example.test`;
const password = `Phase4-${randomUUID()}`;
const account = await auth.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: "Tài khoản minh họa" } });
assert.equal(account.error, null);
const output = fileURLToPath(new URL("../../docs/screenshots/phase-4/", import.meta.url));
await mkdir(output, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ baseURL, viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
const oldPages = [
  ["/", /Nhận diện sớm bệnh/], ["/nhan-dien", "Nhận diện bệnh trên lá cà chua"], ["/thu-vien-benh", "Thư viện bệnh lá cà chua"],
];
let predictionId;

async function capture(name, fullPage = false) {
  await expect(page.locator("[data-sonner-toast]")).toHaveCount(0, { timeout: 8000 });
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map((image) => image.decode().catch(() => {})));
    if (document.activeElement instanceof HTMLElement && !document.querySelector('[role="dialog"],[role="menu"]')) {
      document.activeElement.blur();
    }
    if (!document.querySelector('[role="dialog"],[role="menu"]')) window.scrollTo(0, 0);
  });
  await page.screenshot({ path: `${output}${name}.jpg`, type: "jpeg", quality: 82, fullPage });
}

async function open(path, heading) {
  await page.goto(path);
  await page.getByRole("heading", { name: heading, exact: true }).waitFor();
}

try {
  for (const [suffix, width, height] of [["desktop", 1440, 900], ["mobile", 390, 844]]) {
    await page.setViewportSize({ width, height });
    await open("/dang-nhap", "Đăng nhập");
    if (suffix === "desktop") await expect(page.getByRole("banner").getByRole("link", { name: "Đăng nhập" })).toBeVisible();
    await capture(`login-${suffix}`);
    await open("/dang-ky", "Đăng ký");
    await capture(`register-${suffix}`);
  }
  await open("/quen-mat-khau", "Quên mật khẩu");
  await capture("forgot-password");
  await open("/nhan-dien", "Nhận diện bệnh trên lá cà chua");
  await page.getByRole("button", { name: "Chọn mẫu Đốm vòng" }).click();
  await page.getByRole("button", { name: "Bắt đầu nhận diện" }).click();
  await page.getByRole("heading", { name: "Kết quả nhận diện" }).waitFor();
  await page.getByRole("button", { name: "Chưa chính xác" }).click();
  await page.getByLabel("Ghi chú phản hồi").fill("Ghi chú từ phiên khách.");
  await page.getByRole("button", { name: "Lưu kết quả" }).click();
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await page.getByRole("heading", { name: "Kết quả nhận diện" }).waitFor();
  await expect(page.getByLabel("Ghi chú phản hồi")).toHaveValue("Ghi chú từ phiên khách.");
  const saved = page.waitForResponse((response) => response.url().endsWith("/predictions/save") && response.request().method() === "POST");
  await page.getByRole("button", { name: "Lưu kết quả" }).click();
  const response = await saved;
  assert.equal(response.status(), 200);
  ({ id: predictionId } = await response.json());
  await expect(page.getByText("Kết quả đã có trong lịch sử.")).toBeVisible();
  await page.setViewportSize({ width: 1440, height: 900 });
  await capture("save-result", true);

  await page.getByRole("textbox", { name: "Mã lớp đề xuất (tùy chọn)" }).fill("mã không hợp lệ");
  await page.getByRole("button", { name: "Gửi phản hồi" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Mã lớp chỉ gồm" })).toBeVisible();
  await capture("feedback-error", true);
  await page.getByRole("textbox", { name: "Mã lớp đề xuất (tùy chọn)" }).fill("healthy");
  await page.getByRole("button", { name: "Gửi phản hồi" }).click();
  await expect(page.getByText("Đã lưu phản hồi.")).toBeVisible();
  await capture("feedback-success", true);

  await page.getByRole("button", { name: "Tùy chọn tài khoản" }).click();
  await expect(page.getByRole("menu")).toBeVisible();
  await capture("account-dropdown");
  await page.getByRole("menuitem", { name: "Lịch sử nhận diện" }).click();
  await expect(page.getByRole("heading", { name: "Lịch sử nhận diện" })).toBeVisible();
  const details = page.getByRole("link", { name: "Xem chi tiết" });
  await expect(details).toBeVisible();
  await expect(page.getByRole("img", { name: "Ảnh lá đã lưu" })).toBeVisible();
  await capture("history");
  await details.click();
  await expect(page.getByRole("heading", { name: "Kết quả nhận diện" })).toBeVisible();
  await expect(page.getByRole("img", { name: "Lá cà chua được phân tích" })).toBeVisible();
  await capture("history-detail", true);
  await page.getByRole("link", { name: "Quay lại lịch sử" }).click();
  await page.getByRole("button", { name: "Xóa kết quả", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await capture("delete-confirmation");
  await page.getByRole("button", { name: "Xác nhận xóa" }).click();
  await expect(page.getByRole("heading", { name: "Chưa có kết quả đã lưu" })).toBeVisible();
  predictionId = undefined;
  await capture("history-empty");

  for (const [suffix, width, height] of [["desktop", 1440, 900], ["mobile", 390, 844]]) {
    await page.setViewportSize({ width, height });
    await open("/ho-so", "Hồ sơ cá nhân");
    await expect(page.getByLabel("Họ và tên")).toHaveValue("Tài khoản minh họa");
    await capture(`profile-${suffix}`, true);
  }
  for (const [width, height] of [[390, 844], [768, 1024], [1024, 768], [1440, 900]]) {
    await page.setViewportSize({ width, height });
    for (const [path, heading] of [...oldPages, ["/ho-so", "Hồ sơ cá nhân"], ["/lich-su", "Lịch sử nhận diện"]]) {
      await page.goto(path);
      await page.getByRole("heading", { name: heading }).waitFor();
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    }
  }
  console.log("Phase 4 visual: guest recognition, sign-in, save, feedback, private history, deletion and 4 responsive viewports passed.");
} finally {
  if (predictionId) {
    await page.goto("/lich-su").catch(() => {});
    await page.getByRole("button", { name: "Xóa kết quả", exact: true }).click({ timeout: 2000 }).catch(() => {});
    await page.getByRole("button", { name: "Xác nhận xóa" }).click({ timeout: 2000 }).catch(() => {});
  }
  await browser.close();
  await auth.auth.admin.deleteUser(account.data.user.id);
}
