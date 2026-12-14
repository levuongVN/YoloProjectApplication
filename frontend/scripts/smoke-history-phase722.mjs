import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { chromium, expect } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { cleanFixtureUser, fixtureUser, sql, uuid } from "./phase41-fixtures.mjs";

const [sampleCsv, evidence] = process.argv.slice(2);
assert.equal(process.env.PHASE41_DB_PORT, "55402");
assert.equal(process.env.VITE_SUPABASE_URL, "http://127.0.0.1:55401");
const origin = "http://127.0.0.1:5196";
const api = origin + "/api/predictions";
const owner = await fixtureUser();
const foreign = await fixtureUser();
async function token(user) {
  const auth = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    { auth: { persistSession: false, autoRefreshToken: false } });
  const result = await auth.auth.signInWithPassword({ email: user.email, password: user.password });
  assert.equal(result.error, null);
  return { Authorization: `Bearer ${result.data.session.access_token}` };
}
const browser = await chromium.launch();
try {
  sql(`with samples as (select gen_random_uuid() as id, n from generate_series(1,1203) as t(n))
       insert into public.predictions(id,user_id,model_id,status,mode,predicted_class,confidence,inference_time_ms,title,personal_note,image_path)
       select samples.id,${uuid(owner.id)},m.id,'completed','mock','healthy',.87,12,'Dữ liệu thử ' || n,'Ghi chú tổng hợp',
       ${uuid(owner.id)}::text || '/' || samples.id || '/original.jpg'
       from public.ai_models m cross join samples where m.version='mock-0.3';`);
  const id = sql(`select id from public.predictions where user_id=${uuid(owner.id)} limit 1`);
  sql(`with sample as (select gen_random_uuid() as id)
       insert into public.predictions(id,user_id,model_id,status,mode,inference_time_ms,title,image_path)
       select sample.id,${uuid(foreign.id)},m.id,'completed','mock',0,'PRIVATE-OTHER-ACCOUNT',
       ${uuid(foreign.id)}::text || '/' || sample.id || '/original.jpg'
       from public.ai_models m cross join sample where version='mock-0.3';`);

  const page = await browser.newPage({ baseURL: origin });
  await page.goto("/dang-nhap");
  await page.getByLabel("Email", { exact: true }).fill(owner.email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(owner.password);
  await page.locator("form").getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await page.waitForURL("**/ho-so");
  await page.goto(`/lich-su/${id}`);
  await page.getByLabel("Tiêu đề", { exact: true }).fill("=2026 Lá tầng dưới");
  await page.locator("form").filter({ has: page.getByRole("heading", { name: "Tiêu đề và ghi chú riêng" }) })
    .locator("textarea").fill('Ghi chú, "dòng một"\nDòng hai');
  await page.getByRole("button", { name: "Lưu tiêu đề và ghi chú" }).click();
  await expect(page.getByText("Đã lưu tiêu đề và ghi chú.")).toBeVisible();
  await page.goto("/lich-su");
  await page.getByLabel("Tìm kết quả").fill("Lá tầng dưới");
  await page.getByRole("button", { name: "Áp dụng bộ lọc" }).click();
  await expect(page.getByRole("heading", { name: "=2026 Lá tầng dưới" })).toBeVisible();
  const next = page.waitForEvent("download");
  await page.getByRole("button", { name: "Tải CSV theo bộ lọc" }).click();
  await (await next).saveAs(sampleCsv);
  await page.getByLabel("Tìm kết quả").fill("");
  await page.getByRole("button", { name: "Áp dụng bộ lọc" }).click();
  const cappedDownload = page.waitForEvent("download");
  await page.getByRole("button", { name: "Tải CSV theo bộ lọc" }).click();
  await cappedDownload;
  await expect(page.getByText("CSV chứa 1.000 kết quả mới nhất.", { exact: false })).toBeVisible();

  const own = await token(owner);
  const stranger = await token(foreign);
  const detail = await fetch(`${api}/${id}`, { headers: own }).then((response) => response.json());
  assert.equal(detail.confidence, .87);
  assert.equal(detail.title, "=2026 Lá tầng dưới");
  const denied = await fetch(`${api}/${id}/metadata`, { method: "PUT",
    headers: { ...stranger, "Content-Type": "application/json" }, body: JSON.stringify({ title: "Denied" }) });
  assert.equal(denied.status, 404);
  assert.equal((await fetch(api + "/export")).status, 401);
  const csv = await fetch(api + "/export?query=L%C3%A1+t%E1%BA%A7ng+d%C6%B0%E1%BB%9Bi", { headers: own }).then((response) => response.text());
  assert.ok(csv.includes("\"'=2026 Lá tầng dưới\"") && csv.includes('\"Ghi chú, \"\"dòng một\"\"\nDòng hai\"'));
  const requestMs = [];
  let bytes, count;
  for (let index = 0; index < 5; index++) {
    const started = performance.now();
    const reply = await fetch(api + "/export", { headers: own });
    assert.equal(reply.status, 200);
    assert.equal(reply.headers.get("x-history-export-truncated"), "true");
    const data = await reply.text();
    requestMs.push(Math.round((performance.now() - started) * 10) / 10);
    assert.ok(!data.includes("PRIVATE-OTHER-ACCOUNT"));
    assert.ok(!data.includes("/object/sign/"));
    bytes = Buffer.byteLength(data);
    const exported = data.match(/"[\da-f-]{36}","/g);
    count = exported.length;
    assert.equal(count, 1000);
  }
  await writeFile(evidence, JSON.stringify({ ownerRows: 1203, cap: count, requestsMs: requestMs,
    bytes, forbiddenOtherEditStatus: denied.status, csvFormulaNeutralized: true, originalConfidence: detail.confidence,
    ownerOnly: true, uiFiltersAndDownload: true, uiTruncationNotice: true }, null, 2) + "\n");
} finally {
  await browser.close();
  sql(`delete from public.predictions where user_id in (${uuid(owner.id)},${uuid(foreign.id)})`);
  await cleanFixtureUser(owner);
  await cleanFixtureUser(foreign);
}
