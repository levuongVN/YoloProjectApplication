import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium, expect } from "@playwright/test";
import { cleanFixtureUser, fixturePrediction, fixtureUser } from "./phase41-fixtures.mjs";

const stage = process.argv[2];
assert.ok(stage === "before" || stage === "after");
const after = stage === "after";
const baseURL = process.env.PHASE4_UI_URL ?? "http://127.0.0.1:5186";
assert.equal(new URL(baseURL).hostname, "127.0.0.1");
const user = await fixtureUser();
const other = await fixtureUser();
const out = fileURLToPath(new URL(`../../docs/screenshots/phase-4.1/${stage}/`, import.meta.url));
await mkdir(out, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ baseURL, viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
page.setDefaultTimeout(12_000);

const exactHeading = (name) => page.getByRole("heading", { name, exact: true });
async function capture(name, fullPage = true) {
  await expect(page.locator("[data-sonner-toast]")).toHaveCount(0, { timeout: 8500 });
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map((image) => image.decode().catch(() => {})));
    if (!document.querySelector('[role="dialog"],[role="menu"],[role="listbox"]')) {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      window.scrollTo(0, 0);
    }
  });
  await page.screenshot({ path: `${out}${name}.jpg`, quality: 84, animations: "disabled", fullPage });
}

async function login(as) {
  await page.getByLabel("Email", { exact: true }).fill(as.email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(as.password);
  await page.locator("form").getByRole("button", { name: "Đăng nhập", exact: true }).click();
}

async function filter(text) {
  await page.getByRole("searchbox", { name: "Tìm kết quả" }).fill(text);
  await page.getByRole("button", { name: after ? "Áp dụng bộ lọc" : "Tìm kiếm", exact: true }).click();
}

try {
  for (const [suffix, width, height] of [["desktop", 1440, 900], ["mobile", 390, 844]]) {
    await page.setViewportSize({ width, height });
    await page.goto("/dang-nhap");
    await exactHeading(after ? "Chào mừng trở lại" : "Đăng nhập").waitFor();
    if (after && suffix === "desktop") {
      const password = page.getByLabel("Mật khẩu", { exact: true });
      await page.getByRole("button", { name: "Hiện mật khẩu", exact: true }).click();
      await expect(password).toHaveAttribute("type", "text");
      await page.getByRole("button", { name: "Ẩn mật khẩu", exact: true }).click();
      await expect(password).toHaveAttribute("type", "password");
    }
    await capture(`login-${suffix}`, false);
    await page.goto("/dang-ky");
    await exactHeading(after ? "Tạo tài khoản TomatoCare AI" : "Đăng ký").waitFor();
    await capture(`register-${suffix}`, false);
    if (after && suffix === "desktop") {
      await page.getByLabel("Họ và tên").fill("Kiểm tra biểu mẫu");
      await page.getByLabel("Email", { exact: true }).fill("validation@example.test");
      await page.getByLabel("Mật khẩu", { exact: true }).fill("Test-password-1");
      await page.getByLabel("Xác nhận mật khẩu", { exact: true }).fill("Test-password-2");
      await page.locator("form").getByRole("button", { name: "Đăng ký", exact: true }).click();
      await expect(page.getByRole("alert")).toContainText("Mật khẩu xác nhận chưa khớp.");
    }
  }
  await page.goto("/quen-mat-khau");
  await exactHeading("Quên mật khẩu").waitFor();
  await capture("forgot-password", false);

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/nhan-dien");
  await page.getByRole("button", { name: "Chọn mẫu Đốm vòng" }).click();
  await page.getByRole("button", { name: "Bắt đầu nhận diện" }).click();
  await page.getByRole("button", { name: "Chưa chính xác" }).click();
  await page.getByLabel("Ghi chú phản hồi").fill("Cần đối chiếu với các lá khác.");
  await page.getByRole("button", { name: "Lưu kết quả" }).click();
  if (after) {
    await login({ ...user, password: "Incorrect-password-41" });
    await expect(page.getByRole("alert")).toContainText("Email hoặc mật khẩu chưa đúng.");
  }
  await login(user);
  await expect(page.getByLabel("Ghi chú phản hồi")).toHaveValue("Cần đối chiếu với các lá khác.");
  await page.getByRole("button", { name: "Lưu kết quả" }).click();
  await expect(page.getByText("Kết quả đã có trong lịch sử.")).toBeVisible();
  await capture("save-result");
  if (after) {
    const combo = page.getByRole("combobox", { name: /Bệnh đề xuất/ });
    await combo.fill("earl");
    await expect(page.getByRole("option", { name: /Bệnh đốm vòng/ })).toBeVisible();
    await capture("feedback-combobox");
    await combo.press("ArrowDown");
    await combo.press("Enter");
    await expect(combo).toHaveValue("Bệnh đốm vòng");
    await page.getByRole("button", { name: "Gửi phản hồi", exact: true }).click();
    await expect(page.getByText("Đã lưu phản hồi.")).toBeVisible();
    await combo.fill("khong xac dinh");
    await combo.press("ArrowDown");
    await combo.press("Enter");
    const update = page.waitForResponse((response) => response.request().method() === "PUT" &&
      response.url().includes("/feedback"));
    await page.getByRole("button", { name: "Cập nhật phản hồi", exact: true }).click();
    const updated = await update;
    assert.ok(updated.ok());
    assert.equal((await updated.json()).suggestedClass, null);
    await expect(page.getByText("Đã lưu phản hồi.")).toBeVisible();
  } else {
    await page.getByRole("textbox", { name: "Mã lớp đề xuất (tùy chọn)" }).focus();
    await capture("feedback-combobox");
  }

  await page.getByRole("button", { name: "Tùy chọn tài khoản" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menu")).toBeVisible();
  await capture("account-dropdown", false);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Tùy chọn tài khoản" })).toBeFocused();

  for (const [suffix, width, height] of [["desktop", 1440, 900], ["mobile", 390, 844]]) {
    await page.setViewportSize({ width, height });
    await page.goto("/ho-so");
    await expect(page.getByLabel("Họ và tên")).toHaveValue("Vườn cà chua thử nghiệm");
    await capture(`profile-${suffix}`);
  }
  if (after) {
    await page.getByLabel("Họ và tên").fill("Vườn cà chua đã cập nhật");
    await page.getByRole("button", { name: "Cập nhật hồ sơ" }).click();
    await expect(page.getByRole("heading", { name: "Vườn cà chua đã cập nhật" })).toBeVisible();
  }

  const low = await fixturePrediction(user.id, { kind: "low", hours: 0.01 });
  await fixturePrediction(user.id, { kind: "healthy", hours: 0.02 });
  await fixturePrediction(user.id, { kind: "empty", hours: 0.03 });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/lich-su");
  await expect(page.getByRole("link", { name: "Xem chi tiết" })).toHaveCount(4);
  if (after) {
    await expect(page.getByRole("heading", { name: "Lá khỏe", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Không có kết quả phù hợp", exact: true })).toBeVisible();
  }
  await capture("history-desktop");
  const lowRow = page.locator("li").filter({ has: page.locator(`a[href="/lich-su/${low.id}"]`) });
  await expect(lowRow.getByRole("heading", { name: after ? "Chưa đủ cơ sở nhận diện" : "Bệnh đốm vòng" })).toBeVisible();
  const box = await lowRow.boundingBox();
  assert.ok(box && box.height > 0);
  await lowRow.screenshot({ path: `${out}history-low-confidence.jpg`, quality: 84, animations: "disabled" });
  for (const [width, height] of [[320, 720], [360, 800], [390, 844], [430, 930], [768, 1024], [1024, 768], [1280, 800], [1440, 900]]) {
    await page.setViewportSize({ width, height });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    if (width === 390) await capture("history-mobile");
    for (const route of ["/dang-nhap", "/dang-ky", "/ho-so"]) {
      await page.goto(route);
      await page.locator("main h1").waitFor();
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    }
    await page.goto("/lich-su");
    await page.getByRole("heading", { name: "Lịch sử nhận diện" }).waitFor();
  }
  await filter("không khớp danh mục");
  await exactHeading("Không tìm thấy kết quả phù hợp").waitFor();
  await capture("history-filter-empty");
  await page.goto("/lich-su");
  if (after) {
    await page.getByLabel("Chế độ", { exact: true }).selectOption("model");
    await page.getByRole("button", { name: "Áp dụng bộ lọc" }).click();
    await exactHeading("Không tìm thấy kết quả phù hợp").waitFor();
    await page.getByRole("button", { name: "Xóa bộ lọc", exact: true }).first().click();
    await expect(page.getByText("4 kết quả đã lưu")).toBeVisible();
    await page.getByLabel("Từ ngày").fill("2020-01-01");
    await page.getByLabel("Đến ngày").fill("2020-01-02");
    await page.getByRole("button", { name: "Áp dụng bộ lọc" }).click();
    await exactHeading("Không tìm thấy kết quả phù hợp").waitFor();
  }
  for (let index = 0; index < 9; index++) await fixturePrediction(user.id, { hours: index + 1 });
  await page.goto("/lich-su");
  await expect(page.getByRole("link", { name: "Xem chi tiết" })).toHaveCount(12);
  await capture("history-many");
  await page.getByRole("button", { name: after ? "Trang sau" : "Sau", exact: true }).click();
  await expect(page.getByRole("link", { name: "Xem chi tiết" })).toHaveCount(1);
  const deletedLink = await page.getByRole("link", { name: "Xem chi tiết" }).getAttribute("href");
  assert.ok(deletedLink);
  await page.getByRole("button", { name: "Xóa kết quả", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await capture("delete-confirmation", false);
  await page.getByRole("button", { name: "Xác nhận xóa" }).click();
  await expect(page.getByRole("link", { name: "Xem chi tiết" })).toHaveCount(12);
  await page.goto(deletedLink);
  await expect(page.getByRole("alert")).toContainText("Dữ liệu này không còn khả dụng.");

  await page.getByRole("button", { name: "Tùy chọn tài khoản" }).click();
  await page.getByRole("menuitem", { name: "Đăng xuất" }).click();
  await page.waitForURL("/");
  await page.goto("/lich-su");
  await login(other);
  await exactHeading("Chưa có kết quả đã lưu").waitFor();
  await expect(page.getByRole("img", { name: "Ảnh lá đã lưu" })).toHaveCount(0);
  await capture("history-empty");
  if (after) {
    await page.getByRole("link", { name: "Bắt đầu nhận diện", exact: true }).click();
    await page.getByRole("button", { name: "Chọn mẫu Đốm vòng" }).click();
    await page.getByRole("button", { name: "Bắt đầu nhận diện" }).click();
    await expect(page.getByRole("heading", { name: "Kết quả nhận diện" })).toBeVisible();
    await page.route("**/api/predictions/save", (route) => route.fulfill({
      status: 400, headers: { "Access-Control-Allow-Origin": baseURL },
      json: { code: "receipt_expired", title: "Phiếu lưu đã hết hạn. Hãy nhận diện lại ảnh để có kết quả mới." },
    }), { times: 1 });
    let inferenceRequests = 0;
    page.on("request", (request) => {
      if (request.method() === "POST" && request.url().endsWith("/api/predictions")) inferenceRequests++;
    });
    await page.getByRole("button", { name: "Lưu kết quả" }).click();
    await expect(page.getByRole("alert")).toContainText("Phiếu lưu đã hết hạn.");
    await expect(page.getByRole("link", { name: "Nhận diện lại ảnh" })).toBeVisible();
    assert.equal(inferenceRequests, 0);
  }
  console.log(`Phase 4.1 ${stage}: local account, save, history and responsive review complete.`);
} finally {
  await browser.close();
  await cleanFixtureUser(user);
  await cleanFixtureUser(other);
}
