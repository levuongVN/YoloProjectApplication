import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { createClient } from "@supabase/supabase-js";

const authOrigin = "http://127.0.0.1:55401";
const apiOrigin = "http://127.0.0.1:5196";
assert.equal(process.env.VITE_SUPABASE_URL, authOrigin);
assert.equal(process.env.PHASE41_DB_PORT, "55402");
assert.ok(process.argv[2], "Pass a destination for the sanitized fixture evidence.");

const { cleanFixtureUser, fixtureUser, sql, supabaseAdmin, uuid } = await import("./phase41-fixtures.mjs");
const account = await fixtureUser();
const avatarKey = `${account.id}/avatar.jpg`;
const avatar = await readFile(new URL("../src/assets/photos/blurry.jpg", import.meta.url));
const publicKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const browserAuth = createClient(authOrigin, publicKey, { auth: { persistSession: false, autoRefreshToken: false } });
const result = { mode: "fixture-boundary-audit", isolated: true };
let accountRemoved = false;

const sessionCount = () => Number(sql(`select count(*) from auth.sessions where user_id = ${uuid(account.id)}`));
const avatarCount = () => Number(sql(`select count(*) from storage.objects where bucket_id = 'profile-avatars'
  and name = ${uuid(account.id)}::text || '/avatar.jpg'`));
const avatarBucket = supabaseAdmin.storage.from("profile-avatars");

async function surfaceStatuses(session, label) {
  assert.ok(Math.floor(Date.now() / 1000) < session.expires_at, "Fixture token already expired");
  const headers = { Authorization: `Bearer ${session.access_token}` };
  const supabase = { ...headers, apikey: publicKey };
  const status = async (url, options) => {
    const response = await fetch(url, { ...options, signal: AbortSignal.timeout(6000) });
    await response.body?.cancel();
    return response.status;
  };
  const [authProfile, appProfileUpdate, ownStorageUpload, postgrestBusinessRead, appAdminRead] = await Promise.all([
    status(`${authOrigin}/auth/v1/user`, { method: "PUT",
      body: JSON.stringify({ data: { fixture_check: label } }),
      headers: { ...supabase, "Content-Type": "application/json" } }),
    status(`${apiOrigin}/api/users/me`, {
      method: "PUT", headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ fullName: "Tài khoản kiểm thử vòng đời" }),
    }),
    status(`${authOrigin}/storage/v1/object/profile-avatars/${avatarKey}`, {
      method: "POST", headers: { ...supabase, "Content-Type": "image/jpeg", "x-upsert": "true" }, body: avatar,
    }),
    status(`${authOrigin}/rest/v1/profiles?select=id&limit=1`, { headers: supabase }),
    status(`${apiOrigin}/api/admin/models`, { headers }),
  ]);
  return { authProfile, appProfileUpdate, ownStorageUpload, postgrestBusinessRead, appAdminRead, avatarObjects: avatarCount() };
}

function assertAppBlocked(result) {
  assert.equal(result.appProfileUpdate, 403);
  assert.equal(result.appAdminRead, 403);
  assert.ok([400, 403].includes(result.ownStorageUpload));
  assert.equal(result.avatarObjects, 0);
  assert.equal(result.postgrestBusinessRead, 403);
}

try {
  const guest = await fetch(`${apiOrigin}/api/users/me`);
  assert.equal(guest.status, 401);
  await guest.body?.cancel();
  result.guestProfile = guest.status;
  sql(`update public.profiles set role = 'admin' where id = ${uuid(account.id)}`);
  const signedIn = await browserAuth.auth.signInWithPassword({ email: account.email, password: account.password });
  assert.equal(signedIn.error, null);
  const session = signedIn.data.session;
  assert.ok(session);
  assert.equal(sessionCount(), 1);
  result.active = await surfaceStatuses(session, "active");
  assert.deepEqual(result.active, { authProfile: 200, appProfileUpdate: 200, ownStorageUpload: 200,
    postgrestBusinessRead: 403, appAdminRead: 200, avatarObjects: 1 });
  assert.equal((await avatarBucket.remove([avatarKey])).error, null);
  assert.equal(avatarCount(), 0);

  // Install the single inactive state fixture without going through an application deletion workflow.
  sql(`update public.profiles set lifecycle_state = 'deletion_requested', lifecycle_changed_at = now()
       where id = ${uuid(account.id)}`);
  result.deletionRequested = await surfaceStatuses(session, "deletion-requested");
  assertAppBlocked(result.deletionRequested);
  const emailChange = await browserAuth.auth.updateUser({ email: `lifecycle-${randomUUID()}@example.test` });
  result.deletionRequested.authEmailChangeAccepted = emailChange.error === null;
  sql(`update public.profiles set lifecycle_state = 'active', lifecycle_changed_at = null
       where id = ${uuid(account.id)}`);

  const ban = await supabaseAdmin.auth.admin.updateUserById(account.id, { ban_duration: "1h" });
  assert.equal(ban.error, null);
  result.banned = { ...await surfaceStatuses(session, "banned"), sessions: sessionCount() };
  assert.equal(result.banned.authProfile, 403);
  assertAppBlocked(result.banned);
  const unban = await supabaseAdmin.auth.admin.updateUserById(account.id, { ban_duration: "none" });
  assert.equal(unban.error, null);

  const revoked = await supabaseAdmin.auth.admin.signOut(session.access_token);
  assert.equal(revoked.error, null);
  assert.equal(sessionCount(), 0);
  assert.equal((await avatarBucket.remove([avatarKey])).error, null);
  assert.equal(avatarCount(), 0);
  result.revoked = { ...await surfaceStatuses(session, "revoked"), sessions: sessionCount() };
  assert.equal(result.revoked.sessions, 0);
  assert.equal(result.revoked.authProfile, 403);
  assertAppBlocked(result.revoked);

  await cleanFixtureUser(account);
  accountRemoved = true;
  result.fixtureIdentityRemoved = await surfaceStatuses(session, "removed");
  assertAppBlocked(result.fixtureIdentityRemoved);
  await writeFile(process.argv[2], JSON.stringify(result, null, 2) + "\n");
} finally {
  assert.equal((await avatarBucket.remove([avatarKey])).error, null);
  if (!accountRemoved) await cleanFixtureUser(account);
}
