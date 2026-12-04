import { expect, test } from "@playwright/test";

const app = "http://127.0.0.1:5177";
const cors = { "access-control-allow-origin": app };

test("ảnh mẫu ở API mode gửi JPEG multipart và hiển thị response của API", async ({ page }) => {
  await page.route("http://localhost:5080/api/predictions", async (route) => {
    const request = route.request();
    expect(request.method()).toBe("POST");
    expect(request.headers()["content-type"]).toContain("multipart/form-data");
    const body = request.postDataBuffer()!;
    expect(body.indexOf(Buffer.from("ffd8ff", "hex"))).toBeGreaterThan(0);
    expect(body.toString()).toContain('filename="mau-la-khoe.jpg"');
    expect(body.toString()).toContain("Content-Type: image/jpeg");
    await route.fulfill({ headers: cors, json: {
      id: null, mode: "mock",
      model: { name: "Backend E2E", version: "api-test", taskType: "classification" },
      prediction: { className: "other", confidence: 0.89, isLowConfidence: false },
      topPredictions: [{ className: "other", displayName: "Nhãn từ API", confidence: 0.89 }],
      inferenceTimeMs: 12, disease: null, detections: [],
    } });
  });
  await page.goto(`${app}/nhan-dien`);
  await expect(page.getByLabel("Kịch bản mô phỏng")).toHaveCount(0);
  await page.getByRole("button", { name: "Chọn mẫu Lá khỏe mạnh" }).click();
  await page.getByRole("button", { name: "Bắt đầu nhận diện" }).click();
  await expect(page.getByRole("heading", { name: "Nhãn từ API" })).toBeVisible();
  await expect(page.getByText("Backend E2E")).toBeVisible();
});

test("thư viện API hiển thị lỗi, thử lại và dùng nội dung trả về", async ({ page }) => {
  let offline = true;
  await page.route("http://localhost:5080/api/diseases?*", async (route) => {
    if (offline) return route.fulfill({ headers: cors, status: 503 });
    return route.fulfill({ headers: cors, json: {
      items: [{
        id: "api-item", className: "early_blight", category: "pest", conditions: [], isPublished: true, imageUrl: null,
        info: { displayNameVi: "Mục từ backend", displayNameEn: "API entry", description: "Thông tin từ máy chủ",
          symptoms: [], causes: [], treatment: [], prevention: [], referenceSources: [] },
      }], total: 1, page: 1, pageSize: 48,
    } });
  });
  await page.goto(`${app}/thu-vien-benh`);
  await expect(page.getByRole("alert")).toContainText("Không tải được thư viện bệnh");
  offline = false;
  await page.getByRole("button", { name: "Thử lại" }).click();
  await expect(page.getByRole("heading", { name: "Mục từ backend" })).toBeVisible();
  await page.getByRole("button", { name: "Sâu hại", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Mục từ backend" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Bệnh đốm vòng" })).toHaveCount(0);
});
