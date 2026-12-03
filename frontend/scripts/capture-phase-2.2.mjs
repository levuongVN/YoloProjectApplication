import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const stage = process.argv[2];
if (stage !== "before" && stage !== "after" && stage !== "final") throw new Error("Pass before, after or final");
const output = fileURLToPath(new URL(`../../docs/screenshots/phase-2.2/${stage}/`, import.meta.url));
const baseURL = process.env.UI_PREVIEW_URL ?? "http://127.0.0.1:5180";
await mkdir(output, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ baseURL, viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });

async function canvasReady(canvas) {
  await canvas.scrollIntoViewIfNeeded();
  const element = await canvas.elementHandle();
  try {
    await page.waitForFunction((node) => {
      if (!node.getBoundingClientRect().width) return false;
      return (node.getContext("2d")?.getImageData(node.width / 2, node.height / 2, 1, 1).data[3] ?? 0) > 0;
    }, element);
  } finally {
    await element.dispose();
  }
}

async function capture(name, fullPage = false) {
  // Chromium stitches the document relative to the current scroll offset.
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map((image) => {
      image.loading = "eager";
      return image.decode().catch(() => {});
    }));
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    window.scrollTo(0, 0);
  });
  await page.waitForFunction(() => window.scrollY === 0);
  await page.screenshot({ path: `${output}${name}.jpg`, fullPage, quality: 82, animations: "disabled" });
}

async function result(sample, heading) {
  await page.goto("/nhan-dien");
  await page.getByRole("button", { name: sample, exact: true }).click();
  await page.getByRole("button", { name: "Bắt đầu nhận diện", exact: true }).click();
  await page.getByRole("heading", { name: heading, exact: true }).waitFor();
  await page.getByText("Báo cáo đã sẵn sàng.", { exact: true }).waitFor({ state: "hidden" });
}

async function diseaseDialog() {
  await page.goto("/thu-vien-benh");
  await page.getByRole("button", { name: "Xem chi tiết Bệnh đốm vòng" }).click();
  await page.getByRole("dialog").waitFor();
  await capture("disease-dialog");
}

async function captureFinal() {
  const scenarios = [
    { name: "high", sample: "Chọn mẫu Đốm vòng", heading: "Bệnh đốm vòng" },
    { name: "low", sample: "Chọn mẫu Ảnh mờ", heading: "Chưa đủ cơ sở nhận diện" },
    { name: "healthy", sample: "Chọn mẫu Lá khỏe mạnh", heading: "Lá khỏe" },
  ];
  for (const { name, sample, heading } of scenarios) {
    await result(sample, heading);
    await capture(`result-${name}-desktop`, true);
  }
  await diseaseDialog();
  await page.setViewportSize({ width: 390, height: 844 });
  for (const { name, sample, heading } of scenarios.slice(0, 2)) {
    await result(sample, heading);
    await capture(`result-${name}-mobile`, true);
  }
}

async function captureComparison() {
  for (const [label, width, height] of [["desktop", 1440, 900], ["mobile", 390, 844]]) {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await canvasReady(page.getByRole("img", { name: "Mô hình lá cà chua tương tác" }));
    await capture(`home-${label}`, true);
    await page.goto("/nhan-dien");
    await page.getByRole("heading", { name: "Chọn ảnh mẫu để thử nhanh" }).waitFor();
    await capture(`detect-${label}`, true);
    await page.goto("/thu-vien-benh");
    await page.getByRole("heading", { name: "Bệnh đốm vòng", exact: true }).waitFor();
    await canvasReady(page.getByRole("img", { name: "Mô hình lá cà chua tương tác" }));
    await capture(`library-${label}`, true);
  }
  await result("Chọn mẫu Ảnh mờ", "Chưa đủ cơ sở nhận diện");
  await capture("result-mobile");
  await page.setViewportSize({ width: 1440, height: 900 });
  await result("Chọn mẫu Đốm vòng", "Bệnh đốm vòng");
  await page.getByRole("tab", { name: "Triệu chứng", exact: true }).click();
  const legacyState = await page.locator(".skip-link").evaluate((skip) => ({
    scrollY, skipFocused: document.activeElement === skip,
    skipBottom: skip.getBoundingClientRect().bottom,
    headerTop: document.querySelector("header")?.getBoundingClientRect().top,
  }));
  await writeFile(`${output}capture-state.json`, JSON.stringify(legacyState, null, 2) + "\n");
  await capture("result-high", true);
  await result("Chọn mẫu Ảnh mờ", "Chưa đủ cơ sở nhận diện");
  await capture("result-low", true);
  await result("Chọn mẫu Lá khỏe mạnh", "Lá khỏe");
  await capture("result-healthy", true);
  await diseaseDialog();
  await page.goto("/");
  const canvas = page.getByRole("img", { name: "Mô hình lá cà chua tương tác" });
  await canvasReady(canvas);
  await capture("leaf-inspector");
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.getByRole("button", { name: "Mở rộng mô hình 3D" }).click();
  const dialog = page.getByRole("dialog");
  await canvasReady(dialog.getByRole("img", { name: "Mô hình lá cà chua tương tác" }));
  await dialog.getByRole("button", { name: /đốm vòng đồng tâm/i }).last().click();
  await capture("leaf-expanded");
}

try {
  if (stage === "final") await captureFinal();
  else await captureComparison();
} finally {
  await browser.close();
}
