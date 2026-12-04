import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createClient } from "@supabase/supabase-js";

const { VITE_SUPABASE_URL, Supabase__SecretKey } = process.env;
const dbPort = process.env.PHASE41_DB_PORT ?? "54322";
assert.equal(new URL(VITE_SUPABASE_URL).hostname, "127.0.0.1");
assert.match(dbPort, /^\d{1,5}$/);
export const supabaseAdmin = createClient(VITE_SUPABASE_URL, Supabase__SecretKey,
  { auth: { persistSession: false, autoRefreshToken: false } });
export const uuid = (id) => {
  assert.match(id, /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i);
  return `'${id}'::uuid`;
};
export const bucket = supabaseAdmin.storage.from("prediction-images");

export function sql(input) {
  const result = spawnSync("psql", ["-h", "127.0.0.1", "-p", dbPort, "-U", "postgres", "-d", "postgres",
    "-qAt", "-v", "ON_ERROR_STOP=1"], { input, encoding: "utf8",
    env: { ...process.env, PGPASSWORD: process.env.PHASE41_PG_PASSWORD ?? "postgres" } });
  if (result.status !== 0) throw new Error("Local fixture SQL failed");
  return result.stdout.trim();
}

export async function fixtureUser() {
  const email = `phase41-${randomUUID().slice(0, 8)}@example.test`;
  const password = `Phase41-${randomUUID()}`;
  const { data, error } = await supabaseAdmin.auth.admin.createUser({ email, password, email_confirm: true,
    user_metadata: { full_name: "Vườn cà chua thử nghiệm" } });
  assert.equal(error, null);
  return { id: data.user.id, email, password };
}

export async function fixturePrediction(owner, { kind = "disease", status = "completed", hours = 0, image = true, claim = false } = {}) {
  assert.ok(["disease", "healthy", "low", "empty"].includes(kind));
  assert.ok(["pending", "deleting", "completed"].includes(status));
  assert.ok(Number.isFinite(hours) && hours >= 0);
  const id = randomUUID();
  const path = `${owner}/${id}/original.jpg`;
  const className = kind === "healthy" ? "'healthy'" : kind === "empty" ? "null" : "'early_blight'";
  const confidence = { healthy: "0.94", empty: "null", low: "0.42", disease: "0.87" }[kind];
  const sources = { healthy: "healthy", low: "blurry", empty: "late", disease: "early" };
  if (image) {
    const jpg = await readFile(new URL(`../src/assets/photos/${sources[kind]}.jpg`, import.meta.url));
    assert.equal((await bucket.upload(path, jpg, { contentType: "image/jpeg" })).error, null);
  }
  sql(`insert into public.predictions
      (id, user_id, model_id, disease_id, image_path, predicted_class, confidence, inference_time_ms, mode, status, is_low_confidence, created_at)
      values (${uuid(id)}, ${uuid(owner)}, (select id from public.ai_models where version='mock-0.3'),
      (select id from public.diseases where class_name=${className}), '${path}', ${className}, ${confidence},
      0, 'mock', '${status}', ${kind === "low"}, now() - interval '${hours} hours');
      ${claim ? `insert into tomatocare_private.prediction_receipts (id, user_id, expires_at)
        values (${uuid(id)}, ${uuid(owner)}, now() + interval '${hours >= 2 ? "-2 hours" : "20 minutes"}');` : ""}`);
  return { id, path };
}

export async function cleanFixtureUser(user) {
  const paths = sql(`select image_path from public.predictions where user_id=${uuid(user.id)}`).split("\n").filter(Boolean);
  if (paths.length) {
    assert.equal((await bucket.remove(paths)).error, null);
    sql(`delete from public.predictions where user_id=${uuid(user.id)}`);
  }
  assert.equal((await supabaseAdmin.auth.admin.deleteUser(user.id)).error, null);
}
