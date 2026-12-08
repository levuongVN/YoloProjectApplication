import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, expect } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { cleanFixtureUser, fixtureUser, sql, uuid } from "./phase41-fixtures.mjs";

const baseURL = process.env.PHASE6_UI_URL ?? "http://127.0.0.1:5188";
const api = process.env.PHASE6_API_URL ?? "http://localhost:5087/api";
for (const origin of [baseURL, api]) assert.ok(["127.0.0.1", "localhost"].includes(new URL(origin).hostname));
const output = process.env.PHASE6_SCREENSHOT_DIR
  ? resolve(process.env.PHASE6_SCREENSHOT_DIR) + sep
  : fileURLToPath(new URL("../../docs/screenshots/phase-6/", import.meta.url));
const dataset = process.env.PHASE71_DATASET_SMOKE_DIR;
await mkdir(output, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ baseURL, viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
page.setDefaultTimeout(15_000);
const fixtures = [];
const marker = `Phase6-${randomUUID().slice(0, 8)}`;
let catalogId;

async function makeUser(role) {
  const user = await fixtureUser();
  fixtures.push(user);
  sql(`update public.profiles set role='${role}', full_name='${marker} ${role}' where id=${uuid(user.id)}`);
  const auth = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await auth.auth.signInWithPassword({ email: user.email, password: user.password });
  assert.equal(error, null);
  return { ...user, headers: { Authorization: `Bearer ${data.session.access_token}` } };
}

async function request(path, expected, actor, body, method = "GET") {
  const headers = { ...actor?.headers };
  if (body && !(body instanceof FormData)) headers["Content-Type"] = "application/json";
  const response = await fetch(`${api}${path}`, { headers, method, body: body instanceof FormData ? body : JSON.stringify(body) });
  assert.equal(response.status, expected, `${method} ${path}`);
  return expected === 204 ? null : response.json();
}

async function capture(name) {
  await expect(page.locator("[data-sonner-toast]")).toHaveCount(0, { timeout: 8500 });
  await page.evaluate(async () => {
    await document.fonts.ready;
    const images = [...document.images];
    images.forEach((image) => { image.loading = "eager"; });
    await Promise.all(images.map((image) => image.decode().catch(() => {})));
    window.scrollTo(0, 0);
  });
  // Full-page Chromium capture can resize the viewport and remount an open responsive viewer.
  const fullPage = await page.getByRole("dialog").count() === 0;
  await page.screenshot({ path: `${output}${name}.jpg`, fullPage, quality: 84, animations: "disabled" });
}

async function login(user) {
  await page.getByLabel("Email", { exact: true }).fill(user.email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(user.password);
  await page.locator("form").getByRole("button", { name: "Đăng nhập", exact: true }).click();
}

async function logout() {
  await page.getByRole("button", { name: "Tùy chọn tài khoản" }).click();
  await page.getByRole("menuitem", { name: "Đăng xuất" }).click();
  await expect(page.getByRole("button", { name: "Tùy chọn tài khoản" })).toHaveCount(0);
  await page.waitForURL((url) => url.pathname === "/");
}

async function assertOverlay(scope, result) {
  const overlay = scope.locator("[data-detection-overlay]");
  await expect(overlay.locator("[data-detection-index]")).toHaveCount(result.detections.length);
  await expect.poll(() => overlay.evaluate((svg, data) => {
    const viewport = svg.parentElement.querySelector("img");
    if (!viewport?.naturalWidth || !viewport.naturalHeight) return Number.POSITIVE_INFINITY;
    const imageRect = viewport.getBoundingClientRect();
    const box = svg.querySelector('[data-detection-index="0"] rect').getBoundingClientRect();
    const scale = Math.min(imageRect.width / viewport.naturalWidth, imageRect.height / viewport.naturalHeight);
    const w = viewport.naturalWidth * scale;
    const h = viewport.naturalHeight * scale;
    const [x1, y1, x2, y2] = data.detections[0].box;
    return Math.max(Math.abs(imageRect.left + (imageRect.width - w) / 2 + x1 * w - box.left),
      Math.abs(imageRect.top + (imageRect.height - h) / 2 + y1 * h - box.top),
      Math.abs((x2 - x1) * w - box.width), Math.abs((y2 - y1) * h - box.height));
  }, result), { message: "Bounding box aligns after the image and responsive layout settle." }).toBeLessThan(1);
}

try {
  const user = await makeUser("user");
  const admin = await makeUser("admin");
  const system = await request("/admin/system", 200, admin);
  assert.equal(system.prediction.modelReady, true);
  assert.equal(system.database, "available");
  for (const name of ["database", "auth", "storage"]) {
    const check = system.checks[name];
    assert.equal(check.status, "available", name);
    assert.ok(Date.parse(check.checkedAt) > 0 && check.responseTimeMs >= 0);
    assert.equal(check.failureCode, null);
  }
  assert.equal(system.prediction.model.version, system.official.model.version);
  assert.equal(system.official.classes.length, 9);
  for (const path of ["dashboard", "diseases", "users", "feedbacks", "models", "models/official", "system"]) {
    await request(`/admin/${path}`, 401);
    await request(`/admin/${path}`, 403, user);
    await request(`/admin/${path}`, 200, admin);
  }
  await request("/admin/users", 401, { headers: { Authorization: "Bearer invalid" } });

  const before = await request("/admin/dashboard?period=7d&mode=model", 200, admin);
  const bytes = await readFile(dataset ? resolve(dataset, "sample_003999.jpg") : new URL("../src/assets/photos/late.jpg", import.meta.url));
  const intent = randomUUID();
  const form = new FormData();
  form.append("image", new Blob([bytes], { type: "image/jpeg" }), "moc-suong.jpg");
  form.append("intent", intent);
  const result = await request("/predictions", 200, user, form, "POST");
  assert.equal(result.mode, "model");
  assert.ok(result.detections.length >= 2);
  const savedForm = new FormData();
  savedForm.append("image", new Blob([bytes], { type: "image/jpeg" }), "moc-suong.jpg");
  savedForm.append("intent", intent);
  savedForm.append("receipt", result.receipt);
  const { id } = await request("/predictions/save", 200, user, savedForm, "POST");
  await request("/feedbacks", 201, user, { predictionId: id, isCorrect: false, suggestedClass: "leaf_mold", comment: `${marker} · cần đối chiếu lá` }, "POST");
  const after = await request("/admin/dashboard?period=7d&mode=model", 200, admin);
  assert.equal(after.periodSavedImages, before.periodSavedImages + 1);
  assert.equal(after.periodBoxes, before.periodBoxes + result.detections.length);
  assert.equal(after.byDay.length, 7);
  assert.equal((await request("/admin/dashboard?period=90d", 200, admin)).byDay.length, 90);
  const matches = await request(`/admin/feedbacks?query=${marker}&mode=model&isCorrect=false&pageSize=1`, 200, admin);
  assert.equal(matches.total, 1);
  assert.equal(matches.items[0].modelVersion, result.model.version);
  assert.equal(matches.items[0].suggestedLabel, "Bệnh mốc lá");
  const vietnamese = await request("/admin/feedbacks?query=" + encodeURIComponent("Bệnh mốc lá"), 200, admin);
  assert.ok(vietnamese.items.some((item) => item.predictionId === id));
  const english = await request("/admin/feedbacks?query=Leaf%20Mold", 200, admin);
  assert.ok(english.items.some((item) => item.predictionId === id));
  const registry = await request("/admin/models/official", 200, admin);
  assert.equal(registry.metrics.evaluation.testImages, 404);
  assert.deepEqual((await request("/admin/models?page=100&pageSize=1", 200, admin)).items, []);
  assert.equal((await request("/admin/models/official", 200, admin)).id, registry.id);
  assert.equal((await request("/admin/users?role=admin&pageSize=1", 200, admin)).items[0].role, "admin");
  assert.deepEqual((await request(`/predictions/${id}/report`, 200, user)).result.detections, result.detections);
  await request(`/predictions/${id}/image`, 404, admin);
  await request(`/predictions/${id}/report`, 404, admin);

  await page.goto("/admin/system");
  await page.waitForURL("**/dang-nhap");
  await login(user);
  await page.waitForURL("**/admin/system");
  await expect(page.getByRole("heading", { name: /403/ })).toBeVisible();
  await capture("forbidden");
  if (dataset) {
    await page.goto("/lich-su");
    await expect(page.getByRole("heading", { name: /Lịch sử nhận diện/ })).toBeVisible();
    await capture("history");
  }
  if (dataset) await page.goto("/");
  else await page.getByRole("link", { name: "Về trang chủ" }).click();
  await logout();
  await page.goto("/admin");
  await login(admin);
  await expect(page.getByRole("heading", { name: "Tổng quan quản trị" })).toBeVisible();
  await expect(page.getByText(/ảnh đã lưu · .*bounding box/i)).toBeVisible();
  await capture("dashboard-desktop");
  if (dataset) {
    const prior = await request("/admin/dashboard?period=30d&mode=mock", 200, admin);
    sql(`insert into public.predictions
      (id, user_id, model_id, disease_id, image_path, predicted_class, confidence, inference_time_ms, mode, status, created_at)
      select image_id, ${uuid(user.id)}, (select id from public.ai_models where version='mock-0.3'),
        d.id, ${uuid(user.id)} || '/' || image_id || '/original.jpg', d.class_name, .8, 0, 'mock', 'completed',
        now() - make_interval(days => (n * 11 % 101) / 4)
      from generate_series(1, 60) n cross join lateral (select md5(n::text || ${uuid(user.id)}::text)::uuid as image_id) ids
      join public.diseases d on d.class_name = (array['healthy','late_blight','leaf_mold'])[1 + n % 3];`);
    try {
      const populated = await request("/admin/dashboard?period=30d&mode=mock", 200, admin);
      assert.equal(populated.periodSavedImages, prior.periodSavedImages + 60);
      await page.getByLabel("Chế độ").selectOption("mock");
      await expect(page.getByText(new RegExp(`${populated.periodSavedImages} ảnh đã lưu ·`))).toBeVisible();
      await capture("dashboard-mock-fixture");
      await page.getByLabel("Chế độ").selectOption("model");
    } finally {
      sql(`delete from public.predictions where user_id=${uuid(user.id)} and mode='mock'`);
    }
  }
  await page.getByRole("button", { name: "Thu gọn thanh điều hướng" }).click();
  await capture("sidebar-collapsed");
  await page.getByRole("button", { name: "Mở rộng thanh điều hướng" }).click();
  for (const width of [320, 360, 390, 430, 768, 1024, 1280, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    if (width === 390) {
      await capture("dashboard-mobile");
      await page.getByRole("button", { name: "Mở điều hướng quản trị" }).click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(page.getByRole("button", { name: "Mở điều hướng quản trị" })).toBeFocused();
    }
  }
  await page.getByLabel("Khoảng thời gian").selectOption("7d");
  await page.getByLabel("Chế độ").selectOption("");
  await expect(page.getByRole("heading", { name: "Ảnh đã lưu theo ngày" })).toBeVisible();

  await page.goto("/admin/diseases");
  await expect(page.getByRole("table")).toBeVisible();
  await capture("disease-management");
  await page.getByRole("button", { name: "Thêm mục" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Tên tiếng Việt", { exact: true }).fill(marker);
  await dialog.getByLabel("Tên tiếng Anh", { exact: true }).fill("Phase 6 demo catalog");
  await dialog.getByLabel("Class key").fill(marker.toLowerCase());
  await dialog.getByLabel("Mô tả", { exact: true }).fill("Mục dùng để kiểm thử chức năng thêm, xem trước và ngừng công khai.");
  await dialog.getByRole("button", { name: "Thêm nguồn" }).click();
  await dialog.getByLabel("Tiêu đề nguồn 1").fill("Nguồn dùng cho kiểm thử");
  await dialog.getByLabel("URL nguồn 1").fill("https://example.test/reference");
  await dialog.getByLabel("Công khai trong thư viện").check();
  await dialog.getByRole("button", { name: "Xem trước" }).click();
  await expect(dialog.getByRole("heading", { name: marker })).toBeVisible();
  await capture("disease-preview");
  const created = page.waitForResponse((response) => response.request().method() === "POST" && response.url().endsWith("/admin/diseases"));
  await dialog.getByRole("button", { name: "Lưu mục kiến thức" }).click();
  const createdResponse = await created;
  assert.equal(createdResponse.status(), 201);
  catalogId = (await createdResponse.json()).id;
  await expect(dialog).toHaveCount(0);
  await page.getByLabel("Tên hoặc mã lớp").fill(marker);
  await page.getByRole("button", { name: "Tìm kiếm", exact: true }).click();
  await page.getByRole("button", { name: `Thao tác ${marker}` }).click();
  await page.getByRole("menuitem", { name: "Chỉnh sửa" }).click();
  await capture("disease-edit");
  await dialog.getByLabel("Tên tiếng Anh").fill("Edited Phase 6 demo catalog");
  const changed = page.waitForResponse((response) => response.request().method() === "PUT" && response.url().endsWith(catalogId));
  await dialog.getByRole("button", { name: "Lưu mục kiến thức" }).click();
  assert.equal((await changed).status(), 200);
  await expect(dialog).toHaveCount(0);
  await page.getByRole("button", { name: `Thao tác ${marker}` }).click();
  await page.getByRole("menuitem", { name: "Ngừng công khai" }).click();
  await dialog.getByRole("button", { name: "Xác nhận ngừng công khai" }).click();
  await expect(dialog).toHaveCount(0);
  await request(`/diseases/${catalogId}`, 404);
  const official = await request("/diseases/late_blight", 200);
  await request(`/admin/diseases/${official.id}`, 409, admin, { ...official.info, className: "rename_attempt",
    category: official.category, conditions: official.conditions, isPublished: true }, "PUT");
  await page.getByLabel("Tên hoặc mã lớp").fill("nothing-should-match-this");
  await page.getByRole("button", { name: "Tìm kiếm", exact: true }).click();
  await expect(page.getByText("Không tìm thấy mục kiến thức phù hợp.")).toBeVisible();
  await capture("empty-state");

  await page.goto("/admin/users");
  await page.getByLabel("Tên hoặc ID tài khoản").fill(marker);
  await page.getByRole("button", { name: "Tìm kiếm", exact: true }).click();
  await expect(page.getByRole("table").locator("tbody tr")).toHaveCount(2);
  await capture("users");

  await page.goto("/admin/feedbacks");
  await page.getByLabel("Ghi chú, tên bệnh hoặc mã lớp").fill(marker);
  await page.getByLabel("Đánh giá").selectOption("false");
  await page.getByRole("button", { name: "Áp dụng", exact: true }).click();
  await expect(page.getByRole("table").locator("tbody tr")).toHaveCount(1);
  await capture("feedback");
  await page.getByRole("button", { name: "Chi tiết", exact: true }).click();
  await expect(dialog.getByText(`${marker} · cần đối chiếu lá`)).toBeVisible();
  await capture("feedback-detail");

  await page.goto("/admin/models");
  await expect(page.getByRole("heading", { name: "Model Registry" })).toBeVisible();
  await expect(page.getByRole("table", { name: "Mapping lớp YOLO26-M" }).locator("tbody tr")).toHaveCount(9);
  await capture("model-registry");
  await expect(page.getByRole("region", { name: "Chỉ số thực nghiệm" })).toBeVisible();
  await page.getByRole("region", { name: "Chỉ số thực nghiệm" }).screenshot({ path: `${output}model-metrics.jpg`, quality: 84 });

  await page.goto("/admin/system");
  await expect(page.getByText("AI sẵn sàng")).toBeVisible();
  await capture("system-status");
  if (dataset) {
    await page.route("**/admin/system", async (route) => {
      const response = await route.fetch();
      const body = await response.json();
      body.checks.storage = { ...body.checks.storage, status: "unavailable", failureCode: "storage_unavailable" };
      await route.fulfill({ response, json: body });
    });
    await page.getByRole("button", { name: "Kiểm tra lại" }).click();
    await expect(page.getByText("Một hoặc nhiều dịch vụ đang không khả dụng.")).toBeVisible();
    await capture("system-degraded-browser-fixture");
    await page.unroute("**/admin/system");
  }
  await page.getByRole("link", { name: "Danh mục bệnh", exact: true }).click();
  await page.getByRole("button", { name: "Thêm mục" }).click();
  await dialog.getByLabel("Tên tiếng Việt").fill(marker);
  await dialog.getByLabel("Tên tiếng Anh").fill(marker);
  await dialog.getByLabel("Class key").fill(marker.toLowerCase() + "-revoked");
  await dialog.getByLabel("Mô tả").fill("Kiểm tra thu hồi quyền.");
  sql(`update public.profiles set role='user' where id=${uuid(admin.id)}`);
  await request("/admin/dashboard", 403, admin);
  await dialog.getByRole("button", { name: "Lưu mục kiến thức" }).click();
  await expect(page.getByRole("heading", { name: /403/ })).toBeVisible();
  await expect(page.getByText("AI sẵn sàng")).toHaveCount(0);
  await page.getByRole("link", { name: "Về trang chủ" }).click();
  await logout();

  await page.goto("/nhan-dien");
  if (dataset) await page.locator('input[type="file"]').first().setInputFiles(resolve(dataset, "sample_003999.jpg"));
  else await page.getByRole("button", { name: "Chọn mẫu Mốc sương" }).click();
  const inference = page.waitForResponse((response) => response.request().method() === "POST" && response.url().endsWith("/api/predictions"));
  await page.getByRole("button", { name: "Bắt đầu nhận diện", exact: true }).click();
  const fresh = await (await inference).json();
  assert.equal(fresh.mode, "model");
  await assertOverlay(page, fresh);
  const placement = await page.getByRole("region", { name: "Ảnh nhận diện" }).evaluate((area) =>
    area.querySelector('[aria-label="Điều khiển ảnh"]').getBoundingClientRect().bottom <=
    area.querySelector('[aria-label="Vùng ảnh có thể cuộn khi phóng to"]').getBoundingClientRect().top);
  assert.ok(placement);
  await capture("result-toolbar");
  await page.getByRole("button", { name: "Xem ảnh mở rộng" }).click();
  await assertOverlay(dialog, fresh);
  await dialog.getByRole("button", { name: "Phóng to ảnh" }).click();
  await assertOverlay(dialog, fresh);
  await capture("expanded-viewer");
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Xem ảnh mở rộng" })).toBeFocused();
  await page.setViewportSize({ width: 390, height: 844 });
  await assertOverlay(page, fresh);
  await expect(page.getByText(/cả vùng lá khỏe và vùng có dấu hiệu/)).toBeVisible();
  await capture("mixed-result-mobile");
  if (dataset) {
    const browserSamples = [{ image: "sample_003999.jpg", classes: [...new Set(fresh.detections.map((item) => item.className))], count: fresh.detections.length }];
    for (const name of ["sample_004076.jpg", "sample_003886.jpg", "sample_003937.jpg"]) {
      await page.goto("/nhan-dien");
      await page.locator('input[type="file"]').first().setInputFiles(resolve(dataset, name));
      const response = page.waitForResponse((item) => item.request().method() === "POST" && item.url().endsWith("/api/predictions"));
      await page.getByRole("button", { name: "Bắt đầu nhận diện", exact: true }).click();
      const received = await response;
      assert.equal(received.status(), 200);
      const body = await received.json();
      assert.equal(body.mode, "model");
      await assertOverlay(page, body);
      browserSamples.push({ image: name, classes: [...new Set(body.detections.map((item) => item.className))], count: body.detections.length });
    }
    assert.equal(new Set(browserSamples.flatMap((item) => item.classes)).size, 9);
    await capture("healthy-validation-mobile");
    if (process.env.PHASE71_ADMIN_EVIDENCE) {
      await writeFile(process.env.PHASE71_ADMIN_EVIDENCE, JSON.stringify({ checks: system.checks, browserSamples }, null, 2) + "\n");
    }
  }
  console.log("Phase 6 Admin browser + API passed: Supabase roles/RLS, period and detections, classified feedback, catalog, registry, status, private images, role revocation and real ONNX overlay.");
} finally {
  await browser.close();
  if (catalogId) sql(`delete from public.diseases where id=${uuid(catalogId)}`);
  for (const user of fixtures) await cleanFixtureUser(user);
}
