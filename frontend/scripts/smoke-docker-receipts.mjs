import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { setTimeout as wait } from "node:timers/promises";
import { createClient } from "@supabase/supabase-js";
import { cleanFixtureUser, fixtureUser } from "./phase41-fixtures.mjs";

const [imagePath, output] = process.argv.slice(2);
const project = "tomatocare-phase72";
const envFile = process.env.TOMATOCARE_DOCKER_ENV_FILE;
assert.ok(envFile);
assert.equal(process.env.PHASE41_DB_PORT, "55402");
assert.equal(process.env.VITE_SUPABASE_URL, "http://127.0.0.1:55401");
const origin = "http://127.0.0.1:5196";
const bytes = await readFile(imagePath);
const events = [];
const composeEnv = { ...process.env };
// The fixture client uses a host DSN; Compose must read the container DSN from its env file.
delete composeEnv.ConnectionStrings__DefaultConnection;

function composeWith(files, ...args) {
  return execFileSync("docker", ["compose", "--env-file", envFile, "-p", project, ...files, ...args],
    { encoding: "utf8", env: composeEnv, stdio: ["ignore", "pipe", "ignore"] }).trim();
}

const compose = (...args) => composeWith([], ...args);
const recreate = ["up", "-d", "--no-deps", "--no-build", "--force-recreate"];

async function ready() {
  for (let attempt = 0; attempt < 70; attempt += 1) {
    const reply = await fetch(origin + "/api/health/ready", { signal: AbortSignal.timeout(2000) }).catch(() => null);
    if (reply?.ok && (await reply.json()).modelReady === true) return;
    await wait(500);
  }
  assert.fail("Backend did not regain ONNX readiness.");
}

async function login(user) {
  const client = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    { auth: { persistSession: false, autoRefreshToken: false } });
  const result = await client.auth.signInWithPassword({ email: user.email, password: user.password });
  assert.equal(result.error, null);
  return result.data.session.access_token;
}

async function post(path, intent, token, receipt) {
  const form = new FormData();
  form.set("image", new Blob([bytes], { type: "image/jpeg" }), "validation.jpg");
  form.set("intent", intent);
  if (receipt !== undefined) form.set("receipt", receipt);
  const response = await fetch(origin + "/api/predictions" + path, {
    method: "POST", headers: token ? { Authorization: `Bearer ${token}` } : {}, body: form,
  });
  return { status: response.status, data: await response.json() };
}

async function issue(intent, token) {
  const result = await post("", intent, token);
  assert.equal(result.status, 200);
  assert.equal(result.data.mode, "model");
  assert.ok(result.data.receipt && result.data.detections.length > 0);
  return result.data;
}

const inferenceCount = () => compose("logs", "--no-log-prefix", "backend").split("\n")
  .filter((line) => line.includes("YOLO26 CPU preprocess=")).length;
const keyFileModes = () => compose("exec", "-T", "backend", "sh", "-c",
  "stat -c '%a %u' /var/lib/tomatocare/keys/key-*.xml").split("\n");

const users = [];
try {
  await ready();
  const owner = await fixtureUser();
  users.push(owner);
  const other = await fixtureUser();
  users.push(other);
  let savedId;
  for (const action of ["restart", "recreate"]) {
    const intent = randomUUID();
    const result = await issue(intent);
    const oldId = compose("ps", "-q", "backend");
    const oldModes = keyFileModes();
    assert.ok(oldModes.length > 0 && oldModes.every((entry) => /^600 (?!0$)\d+$/.test(entry)));
    if (action === "restart") compose("restart", "backend");
    else compose(...recreate, "backend");
    await ready();
    const newId = compose("ps", "-q", "backend");
    assert.equal(oldId === newId, action === "restart");
    assert.deepEqual(keyFileModes(), oldModes);
    const before = inferenceCount();
    const token = await login(owner);
    const saved = await post("/save", intent, token, result.receipt);
    assert.equal(saved.status, 200);
    savedId = saved.data.id;
    assert.equal(inferenceCount(), before);
    const report = await fetch(`${origin}/api/predictions/${saved.data.id}/report`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(report.status, 200);
    assert.deepEqual((await report.json()).result.detections, result.detections);
    events.push({ action, saveStatus: saved.status, containerRecreated: oldId !== newId, reranInference: false,
      boxesPreserved: result.detections.length, nonRootKeyFileMode: oldModes[0] });
  }

  const ownerToken = await login(owner);
  const feedback = await fetch(origin + "/api/feedbacks", {
    method: "POST",
    headers: { Authorization: `Bearer ${ownerToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ predictionId: savedId, isCorrect: true, comment: "Docker fixture" }),
  });
  assert.equal(feedback.status, 201);

  const intent = randomUUID();
  const issued = await issue(intent, ownerToken);
  const denied = await post("/save", intent, await login(other), issued.receipt);
  assert.equal(denied.status, 400);
  assert.equal(denied.data.code, "receipt_invalid");
  const unreadable = await post("/save", intent, ownerToken, "invalid-receipt");
  assert.equal(unreadable.status, 400);
  assert.equal(unreadable.data.code, "receipt_invalid");
  events.push({ crossAccountStatus: denied.status, unreadableStatus: unreadable.status });

  assert.ok(process.env.TOMATOCARE_EMPTY_KEY_OVERRIDE);
  try {
    composeWith(["-f", "compose.yaml", "-f", process.env.TOMATOCARE_EMPTY_KEY_OVERRIDE], ...recreate, "backend");
    await ready();
    const rejected = await post("/save", intent, ownerToken, issued.receipt);
    assert.equal(rejected.status, 400);
    assert.equal(rejected.data.code, "receipt_invalid");
    events.push({ action: "empty-key-directory", status: rejected.status, code: rejected.data.code });
  } finally {
    compose(...recreate, "backend");
    await ready();
  }
  assert.equal((await post("/save", intent, ownerToken, issued.receipt)).status, 200);

  const previousFrontend = compose("ps", "-q", "frontend");
  compose("restart", "frontend");
  await ready();
  compose(...recreate, "frontend");
  await ready();
  assert.notEqual(compose("ps", "-q", "frontend"), previousFrontend);
  const relogin = await login(owner);
  const headers = { Authorization: `Bearer ${relogin}` };
  const detail = await fetch(`${origin}/api/predictions/${savedId}/report`, { headers });
  assert.equal(detail.status, 200);
  assert.equal((await detail.json()).feedback.comment, "Docker fixture");
  const signed = await fetch(`${origin}/api/predictions/${savedId}/image`, { headers });
  assert.equal(signed.status, 200);
  const image = await fetch((await signed.json()).url);
  assert.equal(image.status, 200);
  assert.deepEqual(Buffer.from(await image.arrayBuffer()), bytes);
  events.push({ action: "frontend-restart-and-recreate", relogin: true, history: true,
    feedback: true, privateImageBytesMatch: true, originalKeyRingRestored: true });
} finally {
  for (const user of users) await cleanFixtureUser(user);
  await writeFile(output, JSON.stringify({ events }, null, 2) + "\n");
}
