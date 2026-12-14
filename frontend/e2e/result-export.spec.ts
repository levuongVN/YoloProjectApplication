import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";

const fixture = new URL("../src/assets/photos/late.jpg", import.meta.url);

for (const scenario of ["disease", "healthy", "empty"]) {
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
    const bytes = await readFile((await (await pdf).path())!);
    expect(bytes.subarray(0, 5).toString()).toBe("%PDF-");
    expect(bytes.includes(Buffer.from("/ToUnicode"))).toBe(true);
  });
}
