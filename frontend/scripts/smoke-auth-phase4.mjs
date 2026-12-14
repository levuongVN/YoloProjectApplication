import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium, expect } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

const { VITE_SUPABASE_URL: url, VITE_SUPABASE_PUBLISHABLE_KEY: key, Supabase__SecretKey: secret,
  PHASE4_UI_URL: baseURL = "http://127.0.0.1:5173", PHASE4_MAIL_URL: mailURL = "http://127.0.0.1:54324" } = process.env;
assert.ok(url && key && secret);
for (const host of [url, baseURL, mailURL]) assert.ok(["127.0.0.1", "localhost", "[::1]"].includes(new URL(host).hostname));
const admin = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
const browser = await chromium.launch();
const page = await browser.newPage({ baseURL });
const email = `mail-${randomUUID()}@example.test`;
const password = `Phase4-${randomUUID()}`;
const newPassword = `Phase4-${randomUUID()}`;
const profilePassword = `Phase4-${randomUUID()}`;
const stage = process.env.PHASE41_CAPTURE_STAGE;
async function capture(name) {
  if (stage !== "before" && stage !== "after") return;
  const folder = fileURLToPath(new URL(`../../docs/screenshots/phase-4.1/${stage}/`, import.meta.url));
  await mkdir(folder, { recursive: true });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${folder}${name}.jpg`, quality: 85, animations: "disabled" });
}

async function followEmail(type) {
  let link;
  await expect.poll(async () => {
    const address = new URL("/view/latest.html", mailURL);
    address.searchParams.set("query", `to:${email}`);
    const html = await (await fetch(address)).text();
    link = [...html.matchAll(/href=["']([^"']+)["']/g)].map((match) => match[1].replaceAll("&amp;", "&"))
      .find((href) => href.startsWith(url) && new URL(href).searchParams.get("type") === type);
    return !!link;
  }, { timeout: 15_000 }).toBe(true);
  // Avoid reporting the local email token on a failed navigation.
  try { await page.goto(link); } catch { throw new Error("Mailpit verification link navigation failed"); }
}

try {
  await page.goto("/dang-ky");
  await page.getByLabel("Họ và tên").fill("Tài khoản email thử nghiệm");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(password);
  await page.getByLabel("Xác nhận mật khẩu", { exact: true }).fill(password);
  await page.locator("form").getByRole("button", { name: "Đăng ký", exact: true }).click();
  await expect(page.getByText(/hãy kiểm tra email để xác nhận tài khoản/)).toBeVisible();
  await followEmail("signup");
  await expect(page.getByText("Email đã được xác nhận.")).toBeVisible();
  await capture("email-confirmation");
  await page.getByRole("link", { name: "Mở hồ sơ" }).click();
  await expect(page.getByLabel("Họ và tên")).toHaveValue("Tài khoản email thử nghiệm");
  await page.reload();
  await expect(page.getByLabel("Họ và tên")).toHaveValue("Tài khoản email thử nghiệm");
  await page.getByRole("button", { name: "Tùy chọn tài khoản" }).click();
  await page.getByRole("menuitem", { name: "Đăng xuất" }).click();
  await page.waitForURL("/");
  await page.goto("/lich-su");
  await page.waitForURL("/dang-nhap");
  await page.goto("/quen-mat-khau");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Gửi liên kết đặt lại" }).click();
  await expect(page.getByText(/hãy kiểm tra email để đặt lại mật khẩu/)).toBeVisible();
  await followEmail("recovery");
  await expect(page.getByLabel("Mật khẩu", { exact: true })).toBeVisible();
  await capture("reset-password");
  await page.getByLabel("Mật khẩu", { exact: true }).fill(newPassword);
  await page.getByLabel("Xác nhận mật khẩu", { exact: true }).fill(newPassword);
  await page.getByRole("button", { name: "Đặt lại mật khẩu", exact: true }).click();
  await page.waitForURL("/ho-so");
  const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  assert.ok((await client.auth.signInWithPassword({ email, password })).error);
  assert.equal((await client.auth.signInWithPassword({ email, password: newPassword })).error, null);
  const passwordForm = page.locator("form").filter({ has: page.getByRole("heading", { name: "Đổi mật khẩu", exact: true }) });
  await passwordForm.getByLabel("Mật khẩu hiện tại", { exact: true }).fill(newPassword);
  await passwordForm.getByLabel("Mật khẩu mới", { exact: true }).fill(profilePassword);
  await passwordForm.getByLabel("Xác nhận mật khẩu mới", { exact: true }).fill(profilePassword);
  await passwordForm.getByRole("button", { name: "Đổi mật khẩu", exact: true }).click();
  await expect(page.getByText("Đã đổi mật khẩu.", { exact: true })).toBeVisible();
  assert.ok((await client.auth.signInWithPassword({ email, password: newPassword })).error);
  assert.equal((await client.auth.signInWithPassword({ email, password: profilePassword })).error, null);
  console.log("Auth browser: registration, email confirmation, reload, sign-out, protected route, recovery and password change passed.");
} finally {
  await browser.close();
  const { data } = await admin.auth.admin.listUsers({ perPage: 200 });
  const user = data?.users.find((item) => item.email === email);
  if (user) await admin.auth.admin.deleteUser(user.id);
}
