import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

// Run only against an isolated local Supabase stack. Test accounts and data are disposable.
const { VITE_SUPABASE_URL: url, VITE_SUPABASE_PUBLISHABLE_KEY: key,
  Supabase__SecretKey: secret, PHASE4_API_URL = "http://127.0.0.1:5080/api" } = process.env;
assert.ok(url && key && secret);
for (const host of [url, PHASE4_API_URL]) assert.ok(["127.0.0.1", "localhost", "[::1]"].includes(new URL(host).hostname));
const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const adminAuth = createClient(url, secret, opts);
const emails = [];
const ownerA = createClient(url, key, opts);
const ownerB = createClient(url, key, opts);
const password = `Phase4-${randomUUID()}`;
const image = await readFile(new URL("../src/assets/photos/healthy.jpg", import.meta.url));
const otherImage = await readFile(new URL("../src/assets/photos/early.jpg", import.meta.url));
const intent = randomUUID();
let savedId;

async function account(client) {
  const email = `phase4-${randomUUID()}@example.test`;
  emails.push(email);
  const created = await adminAuth.auth.admin.createUser({ email, password, email_confirm: true,
    user_metadata: { full_name: "Tài khoản Phase 4", role: "admin" } });
  assert.equal(created.error, null);
  const wrong = await client.auth.signInWithPassword({ email, password: "Wrong-password" });
  assert.ok(wrong.error);
  const signed = await client.auth.signInWithPassword({ email, password });
  assert.equal(signed.error, null);
  const refreshed = await client.auth.refreshSession();
  assert.equal(refreshed.error, null);
  return refreshed.data.session.access_token;
}

async function api(path, expected, { token, body, method = "GET" } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body && !(body instanceof FormData)) headers["content-type"] = "application/json";
  const response = await fetch(PHASE4_API_URL + path, { method, headers,
    body: body && (body instanceof FormData ? body : JSON.stringify(body)) });
  assert.equal(response.status, expected, `${method} ${path.replace(/[0-9a-f-]{36}/gi, "[id]")}`);
  return expected === 204 ? null : response.json();
}

function form({ bytes = image, receipt, proof = intent } = {}) {
  const body = new FormData();
  body.set("image", new Blob([bytes], { type: "image/jpeg" }), "probe.jpg");
  body.set("intent", proof);
  if (receipt) body.set("receipt", receipt);
  return body;
}

try {
  const tokenA = await account(ownerA);
  const tokenB = await account(ownerB);
  const profile = await api("/users/me", 200, { token: tokenA });
  assert.equal(profile.role, "user");
  assert.equal(profile.fullName, "Tài khoản Phase 4");
  assert.equal((await api("/users/me", 200, { token: tokenA, method: "PUT",
    body: { fullName: "Hồ sơ thử nghiệm", role: "admin" } })).role, "user");
  await api("/admin/dashboard", 403, { token: tokenA });
  const anonymousRows = await createClient(url, key, opts).from("diseases").select("id");
  assert.ok(anonymousRows.error);
  const browserRows = await ownerB.from("profiles").select("id");
  assert.ok(browserRows.error);
  const directStorage = await ownerA.storage.from("prediction-images").upload("unauthorized.jpg", image, { contentType: "image/jpeg" });
  assert.ok(directStorage.error);
  const diseases = await api("/diseases", 200);
  assert.equal(diseases.items.find((item) => item.className === "early_blight").category, "fungal");

  const inference = await api("/predictions", 200, { method: "POST", body: form() });
  const { receipt } = inference;
  assert.equal(inference.mode, "mock");
  assert.equal(inference.disease.displayNameVi, "Bệnh đốm vòng");
  await api("/predictions/save", 401, { method: "POST", body: form({ receipt }) });
  await api("/predictions/save", 400, { token: tokenA, method: "POST", body: form({ receipt: "A" + receipt }) });
  await api("/predictions/save", 400, { token: tokenA, method: "POST", body: form({ bytes: otherImage, receipt }) });
  await api("/predictions/save", 400, { token: tokenB, method: "POST", body: form({ receipt, proof: randomUUID() }) });
  ({ id: savedId } = await api("/predictions/save", 200, { token: tokenA, method: "POST", body: form({ receipt }) }));
  assert.equal((await api("/predictions/save", 200, { token: tokenA, method: "POST", body: form({ receipt }) })).id, savedId);

  const history = await api("/predictions?query=early&page=1&pageSize=1&mode=mock", 200, { token: tokenA });
  assert.equal(history.total, 1);
  assert.equal(history.items[0].id, savedId);
  assert.equal((await api("/predictions", 200, { token: tokenB })).total, 0);
  await api(`/predictions/${savedId}/report`, 404, { token: tokenB });
  await api(`/predictions/${savedId}/image`, 404, { token: tokenB });
  await api(`/predictions/${savedId}`, 404, { token: tokenB, method: "DELETE" });
  const signed = await api(`/predictions/${savedId}/image`, 200, { token: tokenA });
  const download = await fetch(signed.url);
  assert.equal(download.status, 200);
  assert.deepEqual(Buffer.from(await download.arrayBuffer()), image);

  const feedback = { predictionId: savedId, isCorrect: true, comment: "Phản hồi kiểm thử" };
  await api("/feedbacks", 404, { token: tokenB, method: "POST", body: feedback });
  await api("/feedbacks", 201, { token: tokenA, method: "POST", body: feedback });
  await api("/feedbacks", 409, { token: tokenA, method: "POST", body: feedback });
  await api(`/feedbacks/${savedId}`, 200, { token: tokenA, method: "PUT", body: { isCorrect: false, suggestedClass: "healthy" } });
  assert.equal((await api(`/predictions/${savedId}/report`, 200, { token: tokenA })).feedback.isCorrect, false);
  await api(`/predictions/${savedId}`, 204, { token: tokenA, method: "DELETE" });
  await api(`/predictions/${savedId}`, 204, { token: tokenA, method: "DELETE" });
  assert.equal((await api("/predictions", 200, { token: tokenA })).total, 0);
  assert.ok(!(await fetch(signed.url, { cache: "no-store" })).ok);
  await api("/predictions/save", 409, { token: tokenA, method: "POST", body: form({ receipt }) });
  const logout = await ownerA.auth.signOut({ scope: "local" });
  assert.equal(logout.error, null);
  assert.equal((await ownerA.auth.getSession()).data.session, null);
  console.log("Phase 4 local: Auth, profile trigger, role isolation, direct Supabase grants, receipt, PostgreSQL history, private Storage and feedback passed.");
} finally {
  if (savedId) {
    const { data } = await ownerA.auth.getSession();
    if (data.session) await fetch(`${PHASE4_API_URL}/predictions/${savedId}`, {
      method: "DELETE", headers: { Authorization: `Bearer ${data.session.access_token}` },
    });
  }
  const { data } = await adminAuth.auth.admin.listUsers({ perPage: 200 });
  for (const user of data?.users ?? []) {
    if (emails.includes(user.email)) await adminAuth.auth.admin.deleteUser(user.id);
  }
}
