import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";
import { writeFile } from "node:fs/promises";
import { createClient } from "@supabase/supabase-js";
import { cleanFixtureUser, fixtureUser, sql, uuid } from "./phase41-fixtures.mjs";

const supabase = new URL(process.env.VITE_SUPABASE_URL);
assert.equal(supabase.origin, "http://127.0.0.1:55401");
assert.equal(process.env.PHASE41_DB_PORT, "55402");
const api = "http://localhost:5096/api";
const measurements = [];
const users = [];

async function actor(admin = false) {
  const user = await fixtureUser();
  users.push(user);
  if (admin) sql(`update public.profiles set role='admin' where id=${uuid(user.id)}`);
  return user;
}

async function token(user) {
  const client = createClient(supabase.href, process.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await client.auth.signInWithPassword({ email: user.email, password: user.password });
  assert.equal(error, null);
  return data.session.access_token;
}

function seed(first, second, before, volume) {
  sql(`insert into public.predictions
    (id,user_id,model_id,disease_id,image_path,predicted_class,confidence,detections,inference_time_ms,mode,status,created_at)
    select id, owner, (select id from public.ai_models where version='mock-0.3'),
      (select id from public.diseases where class_name='late_blight'),
      owner || '/' || id || '/original.jpg', 'late_blight', .85,
      '[{"ClassName":"late_blight","Box":[0,0,0.5,0.5]},{"ClassName":"leaf_mold","Box":[0.5,0.5,1,1]}]',
      0, 'mock', 'completed', now() - make_interval(days => n % 10, mins => n % 1440)
    from generate_series(${before + 1}, ${volume}) n
    cross join lateral (select md5('closeout-' || n || ${uuid(first.id)}::text)::uuid as id,
      case when n % 2=0 then ${uuid(first.id)} else ${uuid(second.id)} end as owner) as generated;
    insert into public.feedbacks (prediction_id,user_id,is_correct,suggested_class,comment)
    select id,user_id,false,'leaf_mold','Synthetic closeout fixture'
    from public.predictions where user_id in (${uuid(first.id)},${uuid(second.id)}) on conflict (prediction_id) do nothing;`);
}

async function get(path, access, status = 200) {
  const started = performance.now();
  const response = await fetch(api + path, {
    headers: { Authorization: `Bearer ${access}` }, signal: AbortSignal.timeout(20_000),
  });
  assert.equal(response.status, status, path);
  if (status !== 200) return;
  const body = await response.json();
  return { body, ms: performance.now() - started };
}

async function measure(label, path, access, verify, volume) {
  const samples = [];
  for (let index = 0; index < 22; index++) {
    const { body, ms } = await get(path, access);
    verify(body);
    if (index >= 2) samples.push(Math.round(ms * 100) / 100);
  }
  const sorted = samples.toSorted((a, b) => a - b);
  measurements.push({
    volume, label, samplesMs: samples, medianMs: (sorted[9] + sorted[10]) / 2,
    p95Ms: sorted[Math.ceil(.95 * sorted.length) - 1],
  });
}

try {
  const a = await actor();
  const b = await actor();
  const admin = await actor(true);
  const mold = sql("select id from public.diseases where class_name='leaf_mold'");
  const existingMock = Number(sql("select count(*) from public.predictions where mode='mock' and status='completed' and created_at >= date_trunc('day',now())-interval '29 days'"));
  let before = 0;
  for (const volume of [1000, 10000]) {
    seed(a, b, before, volume);
    before = volume;
    const ownerToken = await token(a);
    const otherToken = await token(b);
    const adminToken = await token(admin);
    const owned = volume / 2;
    const ownId = sql(`select id from public.predictions where user_id=${uuid(a.id)} limit 1`);
    await get(`/predictions/${ownId}/report`, otherToken, 404);
    await get("/admin/dashboard", ownerToken, 403);
    const ids = new Set(sql(`select id from public.predictions where user_id=${uuid(a.id)}`).split("\n"));
    const checkPage = (page) => {
      assert.equal(page.total, owned);
      assert.equal(page.items.length, 20);
      assert.ok(page.items.every((item) => ids.has(item.id)));
    };
    await measure("admin-dashboard", "/admin/dashboard?period=30d&mode=mock", adminToken, (data) => {
      assert.equal(data.periodSavedImages, existingMock + volume);
      assert.ok(data.periodBoxes >= volume * 2);
    }, volume);
    await measure("history-page-1", "/predictions?mode=mock&pageSize=20", ownerToken, checkPage, volume);
    await measure("history-secondary-class-page-2", `/predictions?mode=mock&pageSize=20&page=2&diseaseId=${mold}`,
      ownerToken, (data) => { checkPage(data); assert.equal(data.page, 2); }, volume);
    await measure("admin-feedback-page-2", "/admin/feedbacks?mode=mock&isCorrect=false&page=2&pageSize=20&query=synthetic%20closeout",
      adminToken, (data) => { assert.equal(data.total, volume); assert.equal(data.items.length, 20); }, volume);
  }
} finally {
  await writeFile(process.argv[2], JSON.stringify({ warmupPerCase: 2, repeatsPerCase: 20, crossOwnerStatus: 404, nonAdminStatus: 403, measurements }, null, 2) + "\n");
  for (const user of users) {
    // Synthetic rows contain paths to satisfy the schema and never create Storage objects.
    sql(`delete from public.predictions where user_id=${uuid(user.id)} and mode='mock'`);
    await cleanFixtureUser(user);
  }
}
