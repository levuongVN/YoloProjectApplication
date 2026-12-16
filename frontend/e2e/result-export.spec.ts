import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { PredictionResult } from "../src/types/prediction";

const fixture = new URL("../src/assets/photos/late.jpg", import.meta.url);

for (const scenario of ["disease", "lowConfidence", "healthy", "empty"]) {
  test(`khách tải PDF và ảnh nhận diện · ${scenario}`, async ({ page }) => {
    await page.goto("/nhan-dien");
    const original = await readFile(fixture);
    await page.getByLabel("Ảnh từ thiết bị").setInputFiles({ name: "leaf.jpg", mimeType: "image/jpeg", buffer: original });
    await page.getByLabel("Kịch bản mô phỏng").selectOption(scenario);
    await page.getByRole("button", { name: "Bắt đầu nhận diện" }).click();
    await page.waitForURL("**/ket-qua");
    await expect(page.getByRole("img", { name: "Lá cà chua được phân tích" })).toHaveJSProperty("complete", true);
    const menu = page.getByRole("button", { name: "Tải kết quả" });
    await menu.click();
    const rawDownload = page.waitForEvent("download");
    await page.getByRole("menuitem", { name: "Tải ảnh dùng để nhận diện" }).click();
    expect(await readFile((await (await rawDownload).path())!)).toEqual(original);
    await menu.click();
    const pdf = page.waitForEvent("download");
    await page.getByRole("menuitem", { name: "Tải báo cáo PDF" }).click();
    const download = await pdf;
    const bytes = await readFile((await download.path())!);
    if (process.env.TOMATOCARE_PDF_EVIDENCE_DIR) {
      await download.saveAs(join(process.env.TOMATOCARE_PDF_EVIDENCE_DIR, `mock-${scenario}.pdf`));
    }
    expect(bytes.subarray(0, 5).toString()).toBe("%PDF-");
    expect(bytes.includes(Buffer.from("/ToUnicode"))).toBe(true);
  });
}

const apiApp = "http://127.0.0.1:5177";
const api = "http://localhost:5080/api";
const cors = { "access-control-allow-origin": apiApp };
const official: PredictionResult["model"] = { name: "YOLO26-M", version: "fp32-500087cc5768", taskType: "detection" };
const baseResult: PredictionResult = {
  id: null, mode: "model", model: official, imageWidth: 960, imageHeight: 640,
  prediction: null, topPredictions: [], inferenceTimeMs: 25, disease: null, detections: [],
};
const mixed: PredictionResult = {
  ...baseResult,
  prediction: { className: "early_blight", confidence: 0.45, isLowConfidence: true },
  disease: { displayNameVi: "Ứng viên chưa xác nhận", displayNameEn: "Unconfirmed candidate", description: "",
    symptoms: [], causes: [], treatment: ["Nội dung xử lý ứng viên"], prevention: [], referenceSources: [] },
  detections: Array.from({ length: 46 }, (_, index) => index % 2 ?
    { classId: 1, className: "healthy", displayNameVi: "Lá khỏe", confidence: .91, box: [.08, .07, .6, .7] }
    : { classId: 2, className: "late_blight", displayNameVi: "Bệnh mốc sương", confidence: .87, box: [.2, .21, .8, .7] }),
};
const reportCases = [
  { file: "official-empty", result: baseResult, minPages: 1 },
  { file: "official-mixed", result: mixed, minPages: 2 },
  { file: "historical", result: { ...baseResult, model: { ...official, version: "historical" },
    prediction: { ...mixed.detections[0], isLowConfidence: false }, detections: mixed.detections.slice(0, 1) }, minPages: 1 },
];
for (const { file, result, minPages } of reportCases) {
  test(`PDF kết quả API · ${file}`, async ({ page }) => {
    await page.route(`${api}/predictions`, (route) => route.fulfill({ headers: cors, json: result }));
    await page.route(`${api}/diseases?*`, (route) => route.fulfill({ headers: cors, json: { items: [], total: 0 } }));
    await page.goto(`${apiApp}/nhan-dien`);
    await page.getByLabel("Ảnh từ thiết bị").setInputFiles({ name: "leaf.jpg", mimeType: "image/jpeg", buffer: await readFile(fixture) });
    await page.getByRole("button", { name: "Bắt đầu nhận diện" }).click();
    await page.waitForURL("**/ket-qua");
    await expect(page.getByRole("img", { name: "Lá cà chua được phân tích" })).toHaveJSProperty("complete", true);
    await page.getByRole("button", { name: "Tải kết quả" }).click();
    const pending = page.waitForEvent("download");
    await page.getByRole("menuitem", { name: "Tải báo cáo PDF" }).click();
    const download = await pending;
    const bytes = await readFile((await download.path())!);
    expect(bytes.subarray(0, 5).toString()).toBe("%PDF-");
    expect((bytes.toString("latin1").match(/\/Type\s*\/Page\b/g) ?? []).length).toBeGreaterThanOrEqual(minPages);
    if (process.env.TOMATOCARE_PDF_EVIDENCE_DIR) await download.saveAs(join(process.env.TOMATOCARE_PDF_EVIDENCE_DIR, `${file}.pdf`));
  });
}
