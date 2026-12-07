import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { performance } from "node:perf_hooks";
import { setTimeout as wait } from "node:timers/promises";
import { createClient } from "@supabase/supabase-js";
import { bucket, cleanFixtureUser, fixtureUser, sql, supabaseAdmin, uuid } from "./phase41-fixtures.mjs";

const [scenario, imagePath, output, privateFolder] = process.argv.slice(2);
const dbPort = process.env.PHASE41_DB_PORT;
const api = `http://localhost:${dbPort === "55502" ? "5097" : "5096"}/api`;
const project = "tomatocare-closeout-source";
const sb = new URL(process.env.VITE_SUPABASE_URL);
assert.equal(sb.hostname, "127.0.0.1");
assert.ok(dbPort === "55402" && sb.port === "55401" || dbPort === "55502" && sb.port === "55501");

const events = [];
const temporaryActors = [];
const config = { auth: { persistSession: false, autoRefreshToken: false } };
const publicClient = () => createClient(sb.href, process.env.VITE_SUPABASE_PUBLISHABLE_KEY, config);
const digest = (bytes) => createHash("sha256").update(bytes).digest("hex");
const image = await readFile(imagePath);

function record(step, fields) {
  events.push({ step, ...fields });
}

async function login(actor) {
  const { data, error } = await publicClient().auth.signInWithPassword({ email: actor.email, password: actor.password });
  assert.equal(error, null);
  return data.session;
}

async function request(path, session, options = {}) {
  const start = performance.now();
  const { body, method = "GET" } = options;
  const headers = session ? { Authorization: `Bearer ${session.access_token}` } : {};
  if (body && !(body instanceof FormData)) headers["Content-Type"] = "application/json";
  const res = await fetch(api + path, {
    method, headers, body: body instanceof FormData ? body : JSON.stringify(body), signal: AbortSignal.timeout(45_000),
  });
  const result = await res.json().catch(() => null);
  return { status: res.status, ms: Math.round((performance.now() - start) * 100) / 100, result };
}

function check(value, expected, label) {
  record(label, { status: value.status, responseMs: value.ms, code: value.result?.code });
  assert.equal(value.status, expected, label);
  return value.result;
}

function upload(intent, receipt) {
  const body = new FormData();
  body.set("image", new Blob([image], { type: "image/jpeg" }), "validation.jpg");
  body.set("intent", intent);
  if (receipt) body.set("receipt", receipt);
  return { body, method: "POST" };
}

async function predict(session) {
  const intent = randomUUID();
  const result = check(await request("/predictions", session, upload(intent)), 200, "predict real Validation image");
  assert.equal(result.mode, "model");
  assert.ok(result.receipt && result.detections.length > 0);
  return { intent, result };
}

async function save(session, prediction, expected = 200) {
  return check(await request("/predictions/save", session,
    upload(prediction.intent, prediction.result.receipt)), expected, "save prediction");
}

async function takeAccount(admin = false) {
  const actor = await fixtureUser();
  if (scenario === "infra" || scenario === "consistency") temporaryActors.push(actor);
  if (admin) sql(`update public.profiles set role='admin' where id=${uuid(actor.id)}`);
  return actor;
}

async function eventually(checkAvailable) {
  for (let attempt = 0; attempt < 30; attempt++) {
    if (await checkAvailable().catch(() => false)) return;
    await wait(750);
  }
  assert.fail("Local service did not recover");
}

async function outage(service, callback, checkAvailable) {
  assert.equal(dbPort, "55402");
  const container = `supabase_${service}_${project}`;
  execFileSync("docker", ["stop", "--time", "3", container]);
  try { await callback(); } finally {
    execFileSync("docker", ["start", container]);
    await eventually(checkAvailable);
  }
}

async function runInfrastructure() {
  const actor = await takeAccount();
  const second = await takeAccount();
  const admin = await takeAccount(true);
  let owner = await login(actor);
  let other = await login(second);
  let privileged = await login(admin);
  const first = await predict(owner);
  const { id } = await save(owner, first);
  const survivor = await predict(other);
  const survivorId = (await save(other, survivor)).id;
  check(await request(`/predictions/${survivorId}/report`, owner), 404, "before outage owner isolation");
  check(await request("/admin/system", privileged), 200, "baseline authenticated Admin status");

  await outage("db", async () => {
    for (const path of ["/admin/users", "/predictions"]) {
      const failure = await request(path, privileged);
      const problem = check(failure, 500, `database stopped ${path}`);
      assert.equal(problem.status, 500);
      assert.ok(problem.traceId);
      assert.ok(!problem.items && !problem.detail && !problem.stackTrace);
    }
  }, async () => (await request("/users/me", await login(actor))).status === 200);
  owner = await login(actor);
  privileged = await login(admin);
  check(await request("/admin/users", privileged), 200, "Admin after database restart");
  check(await request(`/predictions/${id}/report`, owner), 200, "history after database restart");

  // Current JWT keys have already been obtained by the API at this point.
  await outage("auth", async () => {
    assert.ok(owner.expires_at * 1000 > Date.now(), "Auth isolation check requires an unexpired token");
    check(await request("/users/me", owner), 200, "current unexpired access token during Auth outage");
    const status = check(await request("/admin/system", privileged), 200, "Admin status during Auth outage");
    assert.equal(status.checks.auth.status, "unavailable");
    record("Auth probe", { outage: status.checks.auth.status });
    for (const [grant, body] of [
      ["password", { email: actor.email, password: actor.password }],
      ["refresh_token", { refresh_token: owner.refresh_token }],
    ]) {
      try {
        const reply = await fetch(new URL(`/auth/v1/token?grant_type=${grant}`, sb), {
          method: "POST", headers: { apikey: process.env.VITE_SUPABASE_PUBLISHABLE_KEY, "Content-Type": "application/json" },
          body: JSON.stringify(body), signal: AbortSignal.timeout(5000),
        });
        assert.ok(reply.status >= 500);
        record(`Auth stopped rejects ${grant}`, { status: reply.status });
      } catch (error) {
        if (error.name !== "TimeoutError") throw error;
        record(`Auth stopped prevents ${grant}`, { clientDeadlineMs: 5000 });
      }
    }
  }, async () => Boolean(await login(actor)));
  owner = await login(actor);
  check(await request("/users/me", owner), 200, "new access token after Auth restart");

  const next = await predict(owner);
  const firstPath = sql(`select image_path from public.predictions where id=${uuid(id)}`);
  const signed = check(await request(`/predictions/${id}/image`, owner), 200, "signed URL before Storage outage");
  const before = await fetch(signed.url);
  assert.equal(before.status, 200);
  assert.equal(digest(Buffer.from(await before.arrayBuffer())), digest(image));
  let pendingId;
  await outage("storage", async () => {
    owner = await login(actor);
    privileged = await login(admin);
    const state = check(await request("/admin/system", privileged), 200, "Admin status during Storage outage");
    assert.equal(state.checks.storage.status, "unavailable");
    await save(owner, next, 503);
    pendingId = sql(`select id from public.predictions where user_id=${uuid(actor.id)} and status='pending'`);
    assert.equal(sql(`select count(*) from tomatocare_private.prediction_receipts where id=${uuid(pendingId)}`), "1");
    check(await request(`/predictions/${id}/image`, await login(actor)), 503, "signed URL issuance during Storage outage");
    try {
      const download = await fetch(signed.url, { signal: AbortSignal.timeout(5000) });
      assert.equal(download.ok, false);
      record("signed object during outage", { status: download.status });
    } catch (error) {
      if (error.name !== "TimeoutError") throw error;
      record("signed object during outage", { clientDeadlineMs: 5000 });
    }
    check(await request(`/predictions/${id}`, await login(actor), { method: "DELETE" }), 503, "delete during Storage outage");
    assert.equal(sql(`select status from public.predictions where id=${uuid(id)}`), "deleting");
    record("durable states", { upload: "pending", delete: "deleting", receiptClaims: 1 });
  }, async () => (await bucket.info(firstPath)).error === null);
  owner = await login(actor);
  other = await login(second);
  const retained = check(await request(`/predictions/${survivorId}/image`, other), 200, "unrelated owner image after Storage recovery");
  assert.equal(digest(Buffer.from(await (await fetch(retained.url)).arrayBuffer())), digest(image));
  assert.equal((await save(owner, next)).id, pendingId);
  check(await request(`/predictions/${id}`, owner, { method: "DELETE" }), 204, "retry delete after Storage recovery");
  assert.ok((await bucket.info(firstPath)).error);
  const finalPath = sql(`select image_path from public.predictions where id=${uuid(pendingId)} and status='completed'`);
  assert.ok(finalPath);
  assert.equal(digest(Buffer.from(await (await bucket.download(finalPath)).data.arrayBuffer())), digest(image));
  const owned = check(await request(`/predictions/${pendingId}/image`, owner), 200, "signed URL after Storage recovery");
  assert.equal(owned.expiresIn, 120);
  record("recovered upload content", { sha256: digest(image), deletedObjectMissing: true });

  console.log("Outage and recovery assertions passed; waiting for actual signed URL expiry.");
  const epoch = performance.now();
  await wait((owned.expiresIn + 3) * 1000);
  const expired = await fetch(owned.url);
  assert.equal(expired.ok, false);
  record("signed URL actual expiry", { elapsedSeconds: Math.round((performance.now() - epoch) / 1000), status: expired.status });
}

async function runConsistency() {
  assert.equal(dbPort, "55402");
  const actor = await takeAccount();
  const session = await login(actor);
  const prediction = await predict(session);
  function interrupt(operation) {
    const event = operation === "update" ? "before update of status" : "before delete";
    const condition = operation === "update" ? "and new.status='completed'" : "";
    sql(`create schema phase71_fixture;
      create function phase71_fixture.reject_write() returns trigger language plpgsql as $$
      begin
        if old.user_id=${uuid(actor.id)} ${condition} then
          raise exception 'Phase 7.1 isolated write failure';
        end if;
        return ${operation === "update" ? "new" : "old"};
      end $$;
      create trigger phase71_fixture_write ${event} on public.predictions
      for each row execute function phase71_fixture.reject_write();`);
  }
  const removeInterruption = () => sql("drop trigger phase71_fixture_write on public.predictions; drop schema phase71_fixture cascade;");
  interrupt("update");
  let path;
  try {
    await save(session, prediction, 500);
    path = sql(`select image_path from public.predictions where user_id=${uuid(actor.id)} and status='pending'`);
    assert.ok(path);
    const stored = await bucket.download(path);
    assert.equal(stored.error, null);
    assert.equal(digest(Buffer.from(await stored.data.arrayBuffer())), digest(image));
    record("upload succeeded, completion write failed", { state: "pending", objectExists: true });
  } finally { removeInterruption(); }

  const { id } = await save(await login(actor), prediction);
  assert.equal(sql(`select count(*) from public.predictions where id=${uuid(id)} and status='completed'`), "1");
  interrupt("delete");
  try {
    check(await request(`/predictions/${id}`, await login(actor), { method: "DELETE" }),
      500, "delete Storage succeeded, DB delete failed");
    assert.equal(sql(`select status from public.predictions where id=${uuid(id)}`), "deleting");
    assert.ok((await bucket.info(path)).error);
    record("object removed before DB delete failed", { state: "deleting", objectExists: false });
  } finally { removeInterruption(); }
  check(await request(`/predictions/${id}`, await login(actor), { method: "DELETE" }), 204, "retry cleanup after middle-point failure");
  assert.equal(sql(`select count(*) from public.predictions where id=${uuid(id)}`), "0");
}

async function verifyExpiredAuthLink() {
  assert.equal(dbPort, "55402");
  const email = `phase71-expiry-${randomUUID()}@example.test`;
  const result = await supabaseAdmin.auth.admin.generateLink({
    type: "signup", email, password: `Phase71-${randomUUID()}`,
    options: { redirectTo: "http://127.0.0.1:5196/xac-nhan-email" },
  });
  assert.equal(result.error, null);
  const id = result.data.user.id;
  try {
    // Backdate the issuing timestamp only for this isolated fixture.
    sql(`update auth.users set confirmation_sent_at=now()-interval '2 days' where id=${uuid(id)}`);
    const link = new URL(result.data.properties.action_link);
    assert.equal(link.origin, sb.origin);
    const response = await fetch(link, { redirect: "manual" });
    const location = response.headers.get("location");
    let code;
    if (location) {
      const redirect = new URL(location);
      code = redirect.searchParams.get("error_code") ?? new URLSearchParams(redirect.hash.slice(1)).get("error_code");
    } else {
      const details = await response.json();
      code = details.error_code;
    }
    assert.equal(code, "otp_expired");
    record("expired Supabase confirmation link", { status: response.status, code, ageDays: 2 });
    assert.equal(sql(`select count(*) from auth.users where id=${uuid(id)} and email_confirmed_at is null`), "1");
  } finally { assert.equal((await supabaseAdmin.auth.admin.deleteUser(id)).error, null); }
}

async function makeSnapshotFixtures() {
  assert.equal(dbPort, "55402");
  const actors = { a: await takeAccount(), b: await takeAccount(), admin: await takeAccount(true) };
  const predictions = [];
  for (const key of ["a", "b"]) {
    const session = await login(actors[key]);
    const prediction = await predict(session);
    const { id } = await save(session, prediction);
    check(await request("/feedbacks", session, { method: "POST", body: { predictionId: id, isCorrect: key === "a" } }),
      201, "persist fixture feedback");
    const path = sql(`select image_path from public.predictions where id=${uuid(id)}`);
    const downloaded = await bucket.download(path);
    assert.equal(downloaded.error, null);
    const bytes = Buffer.from(await downloaded.data.arrayBuffer());
    assert.equal(digest(bytes), digest(image));
    const report = check(await request(`/predictions/${id}/report`, session), 200, "snapshot report");
    predictions.push({ key, id, path, sha256: digest(bytes), report });
  }
  const objects = [];
  const paths = sql("select image_path from public.predictions where status='completed' order by id").split("\n").filter(Boolean);
  for (const [index, path] of paths.entries()) {
    const downloaded = await bucket.download(path);
    assert.equal(downloaded.error, null);
    const bytes = Buffer.from(await downloaded.data.arrayBuffer());
    const file = `object-${index}.jpg`;
    await writeFile(`${privateFolder}/${file}`, bytes, { mode: 0o600 });
    objects.push({ path, file, sha256: digest(bytes) });
  }
  assert.equal(Number(sql("select count(*) from storage.objects where bucket_id='prediction-images'")), objects.length);
  const counts = snapshotCounts();
  await writeFile(`${privateFolder}/fixture.json`, JSON.stringify({ actors, predictions, objects, counts }), { mode: 0o600 });
  record("snapshot logical scope", { ...counts, objects: objects.length });
}

function snapshotCounts() {
  return JSON.parse(sql(`select json_build_object(
    'authUsers', (select count(*) from auth.users), 'profiles',(select count(*) from public.profiles),
    'predictions',(select count(*) from public.predictions), 'feedback',(select count(*) from public.feedbacks),
    'models',(select count(*) from public.ai_models), 'diseases',(select count(*) from public.diseases))`));
}

async function verifyRestoredFixtures() {
  assert.equal(dbPort, "55502");
  const { actors, predictions, objects, counts } = JSON.parse(await readFile(`${privateFolder}/fixture.json`, "utf8"));
  assert.deepEqual(snapshotCounts(), counts);
  for (const object of objects) {
    const bytes = await readFile(`${privateFolder}/${object.file}`);
    assert.equal(digest(bytes), object.sha256);
    assert.equal((await bucket.upload(object.path, bytes, { contentType: "image/jpeg" })).error, null);
  }
  assert.equal(Number(sql("select count(*) from storage.objects where bucket_id='prediction-images'")), objects.length);
  record("restored DB and bucket counts", { ...counts, objects: objects.length });
  const a = await login(actors.a);
  const b = await login(actors.b);
  const admin = await login(actors.admin);
  const sessions = { a, b };
  for (const [key, session] of Object.entries({ a, b, admin })) {
    const profile = check(await request("/users/me", session), 200, "restored identity");
    assert.equal(profile.id, actors[key].id);
    assert.equal(profile.role, key === "admin" ? "admin" : "user");
  }
  for (const prediction of predictions) {
    const { key, id, path, sha256, report } = prediction;
    assert.ok(objects.some((object) => object.path === path && object.sha256 === sha256));
    const session = sessions[key];
    const restoredReport = check(await request(`/predictions/${id}/report`, session), 200, "restored history box and feedback");
    assert.deepEqual(restoredReport.result.detections, report.result.detections);
    assert.deepEqual(restoredReport.feedback, report.feedback);
    const history = check(await request("/predictions?mode=model", session), 200, "restored history filtered by owner");
    assert.ok(history.items.some((item) => item.id === id));
    const signed = check(await request(`/predictions/${id}/image`, session), 200, "new signed URL");
    assert.equal(digest(Buffer.from(await (await fetch(signed.url)).arrayBuffer())), sha256);
    check(await request(`/predictions/${id}/report`, key === "a" ? b : a), 404, "owner boundary after restore");
    check(await request(`/predictions/${id}/image`, admin), 404, "private image stays owner-only after restore");
  }
  const model = check(await request("/admin/models/official", admin), 200, "official registry after restore");
  assert.equal(model.name, "YOLO26-M");
  check(await request("/admin/users", a), 403, "normal user after restore");
  check(await request("/admin/users", admin), 200, "Admin permissions after restore");
}

const cases = { infra: runInfrastructure, consistency: runConsistency, expiry: verifyExpiredAuthLink, snapshot: makeSnapshotFixtures, restore: verifyRestoredFixtures };
assert.ok(Object.hasOwn(cases, scenario));
let passed = false;
try {
  await cases[scenario]();
  passed = true;
} finally {
  try {
    for (const actor of temporaryActors) {
      sql(`delete from tomatocare_private.prediction_receipts where user_id=${uuid(actor.id)}`);
      await cleanFixtureUser(actor);
    }
  } finally {
    await writeFile(output, JSON.stringify({ scenario, passed, events }, null, 2) + "\n");
  }
}
