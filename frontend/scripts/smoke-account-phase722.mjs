import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { chromium, expect } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { cleanFixtureUser, fixtureUser, sql, supabaseAdmin, uuid } from "./phase41-fixtures.mjs";

assert.equal(process.env.PHASE41_DB_PORT, "55402");
const authUrl = "http://127.0.0.1:55401";
assert.equal(process.env.VITE_SUPABASE_URL, authUrl);
const origin = "http://127.0.0.1:5196";
const output = process.argv[2];
const owner = await fixtureUser();
const other = await fixtureUser();
const bucket = "profile-avatars";
const path = `${owner.id}/avatar.jpg`;
const browser = await chromium.launch();
const client = () => createClient(authUrl, process.env.VITE_SUPABASE_PUBLISHABLE_KEY,
  { auth: { persistSession: false, autoRefreshToken: false } });
const authenticated = async (user) => {
  const instance = client();
  const result = await instance.auth.signInWithPassword({ email: user.email, password: user.password });
  assert.equal(result.error, null);
  return instance;
};
const remoteCount = () => Number(sql(`select count(*) from storage.objects where bucket_id='profile-avatars' and name=${uuid(owner.id)}::text || '/avatar.jpg'`));

try {
  const context = await browser.newContext({ baseURL: origin });
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  await page.goto("/dang-nhap");
  await page.getByLabel("Email", { exact: true }).fill(owner.email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(owner.password);
  await page.locator("form").getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await page.waitForURL("**/ho-so");
  const a = await authenticated(owner);
  const b = await authenticated(other);
  const choose = async (name) => {
    const bytes = await readFile(new URL(`../src/assets/photos/${name}.jpg`, import.meta.url));
    await page.getByLabel("Chọn ảnh đại diện").setInputFiles({ name: "avatar.jpg", mimeType: "image/jpeg", buffer: bytes });
    await expect(page.getByRole("img", { name: "Xem trước ảnh đại diện" })).toBeVisible();
  };
  await choose("healthy");
  await page.route("**/storage/v1/object/profile-avatars/**", (route) => route.fulfill({
    status: 503, headers: { "access-control-allow-origin": origin }, json: { message: "fixture" },
  }), { times: 1 });
  await page.getByRole("button", { name: "Lưu ảnh đại diện" }).click();
  await expect(page.getByText("Chưa xác nhận được thay đổi.")).toBeVisible();
  assert.equal(remoteCount(), 0);
  await page.getByRole("button", { name: "Lưu ảnh đại diện" }).click();
  await expect(page.getByText("Đã cập nhật ảnh đại diện.")).toBeVisible();
  assert.equal(remoteCount(), 1);
  const initial = await a.storage.from(bucket).download(path);
  assert.equal(initial.error, null);
  const foreign = await b.storage.from(bucket).download(path);
  assert.ok(foreign.error);
  const foreignWrite = await b.storage.from(bucket).upload(path, initial.data, { contentType: "image/jpeg", upsert: true });
  assert.ok(foreignWrite.error);
  assert.ok((await client().storage.from(bucket).download(path)).error);
  await choose("late");
  await page.getByRole("button", { name: "Lưu ảnh đại diện" }).click();
  await expect(page.getByText("Đã cập nhật ảnh đại diện.")).toBeVisible();
  assert.equal(remoteCount(), 1);
  const replacement = await a.storage.from(bucket).download(path);
  assert.equal(replacement.error, null);
  assert.notDeepEqual(Buffer.from(await replacement.data.arrayBuffer()), Buffer.from(await initial.data.arrayBuffer()));

  const secondTab = await context.newPage();
  await secondTab.goto("/ho-so");
  const avatarInput = (tab) => tab.getByLabel("Chọn ảnh đại diện");
  const uploadAvatar = (tab) => tab.getByRole("button", { name: "Lưu ảnh đại diện" });
  for (const [tab, image] of [[page, "early"], [secondTab, "late"]]) {
    await avatarInput(tab).setInputFiles(new URL(`../src/assets/photos/${image}.jpg`, import.meta.url).pathname);
    await expect(uploadAvatar(tab)).toBeEnabled();
  }
  await Promise.all([uploadAvatar(page).click(), uploadAvatar(secondTab).click()]);
  for (const tab of [page, secondTab]) {
    await expect(tab.getByText("Đã cập nhật ảnh đại diện.")).toBeVisible();
  }
  assert.equal(remoteCount(), 1);
  await choose("healthy");
  let notifyUpload;
  let releaseUpload;
  const uploadIntercepted = new Promise((resolve) => { notifyUpload = resolve; });
  const uploadHeld = new Promise((resolve) => { releaseUpload = resolve; });
  const avatarRoute = "**/storage/v1/object/profile-avatars/**";
  const holdUpload = async (route) => {
    if (route.request().method() !== "POST" && route.request().method() !== "PUT") return route.fallback();
    notifyUpload();
    await uploadHeld;
    return route.continue();
  };
  await page.route(avatarRoute, holdUpload);
  try {
    await uploadAvatar(page).click();
    await uploadIntercepted;
    await expect(page.getByRole("button", { name: "Xóa ảnh đại diện" })).toBeDisabled();
    await secondTab.getByRole("button", { name: "Xóa ảnh đại diện" }).click();
    await expect(secondTab.getByText("Đã xóa ảnh đại diện.")).toBeVisible();
    assert.equal(remoteCount(), 0);
  } finally {
    releaseUpload();
  }
  await expect(page.getByText("Đã cập nhật ảnh đại diện.")).toBeVisible();
  await page.unroute(avatarRoute, holdUpload);
  assert.equal(remoteCount(), 1);
  await secondTab.close();
  await page.getByRole("button", { name: "Xóa ảnh đại diện" }).click();
  await expect(page.getByText("Đã xóa ảnh đại diện.")).toBeVisible();
  assert.equal(remoteCount(), 0);

  const next = `change-${randomUUID()}@example.test`;
  await page.getByLabel("Email mới").fill(next);
  const requestEmailChange = page.getByRole("button", { name: "Gửi yêu cầu đổi email" });
  const reauthPassword = page.locator("form").filter({ has: requestEmailChange }).locator('input[type="password"]');
  const wrongPassword = page.waitForResponse((response) => {
    const url = new URL(response.url());
    return url.origin === authUrl && url.pathname === "/auth/v1/token" && url.searchParams.get("grant_type") === "password";
  });
  await reauthPassword.fill("fixture-wrong-password");
  await requestEmailChange.click();
  assert.equal((await wrongPassword).status(), 400);
  assert.equal(sql(`select email from auth.users where id=${uuid(owner.id)}`), owner.email);
  await reauthPassword.fill(owner.password);
  await page.getByRole("button", { name: "Gửi yêu cầu đổi email" }).click();
  await expect(page.getByText("Chờ xác minh", { exact: false })).toBeVisible();
  async function linkFor(address) {
    let found;
    await expect.poll(async () => {
      const url = new URL("http://127.0.0.1:55404/view/latest.html");
      url.searchParams.set("query", `to:${address}`);
      const result = await (await fetch(url)).text();
      found = [...result.matchAll(/href=["']([^"']+)["']/g)].map((item) => item[1].replaceAll("&amp;", "&"))
        .find((link) => link.startsWith(authUrl) && new URL(link).searchParams.get("type") === "email_change");
      return !!found;
    }, { timeout: 15000 }).toBe(true);
    return found;
  }
  const oldLink = await linkFor(owner.email);
  const newLink = await linkFor(next);
  try { await page.goto(oldLink); } catch { throw new Error("Old-address confirmation navigation failed"); }
  assert.equal(sql(`select email from auth.users where id=${uuid(owner.id)}`), owner.email);
  try { await page.goto(newLink); } catch { throw new Error("New-address confirmation navigation failed"); }
  await expect.poll(() => sql(`select email from auth.users where id=${uuid(owner.id)}`)).toBe(next);
  await expect(page.getByText("Email đã được xác nhận.")).toBeVisible();
  await page.getByRole("link", { name: "Mở hồ sơ" }).click();
  await expect(page.getByText(`Email hiện tại · ${next}`)).toBeVisible();
  let reusedLinkRejected = false;
  try {
    await page.goto(newLink);
    await expect(page.getByRole("alert")).toBeVisible({ timeout: 5000 });
    reusedLinkRejected = true;
  } catch {
    // Keep the test outcome distinct when an Auth instance redirects stale links without a visible error.
  }
  await page.goto("/ho-so");
  await page.getByLabel("Email mới").fill(other.email);
  await page.locator("form").filter({ has: page.getByRole("button", { name: "Gửi yêu cầu đổi email" }) })
    .locator('input[type="password"]').fill(owner.password);
  const duplicate = page.waitForResponse((response) => {
    const url = new URL(response.url());
    return url.origin === authUrl && url.pathname === "/auth/v1/user" && response.request().method() === "PUT";
  });
  await page.getByRole("button", { name: "Gửi yêu cầu đổi email" }).click();
  const duplicateReply = await duplicate;
  assert.equal(sql(`select email from auth.users where id=${uuid(owner.id)}`), next);
  assert.equal(sql(`select email from auth.users where id=${uuid(other.id)}`), other.email);
  await writeFile(output, JSON.stringify({
    avatar: { uploadFailureThenRetry: true, countAfterRetry: 1, anonymousReadDenied: true,
      otherAccountReadDenied: true, otherAccountOverwriteDenied: true, replacementCount: 1,
      concurrentTabsObjectCount: 1, removeWhileUploadHeld: { countAfterRemove: 0, countAfterLaterUpload: 1 },
      objectsAfterRemove: 0 },
    email: { reauthenticated: true, incorrectPasswordRejected: true, pendingState: true, oldAndNewMailboxVerified: true,
      unchangedAfterOnlyOldConfirmation: true, authIdentityAndBrowserSessionUpdated: true,
      reusedLinkRejected, duplicateUpdateStatus: duplicateReply.status(), duplicateIdentityUnchanged: true },
  }, null, 2) + "\n");
} finally {
  await browser.close();
  await supabaseAdmin.storage.from(bucket).remove([path]);
  await cleanFixtureUser(owner);
  await cleanFixtureUser(other);
}
