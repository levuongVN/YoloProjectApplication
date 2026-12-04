import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { fileURLToPath } from "node:url";
import { bucket, cleanFixtureUser, fixturePrediction, fixtureUser, sql, uuid } from "./phase41-fixtures.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url));
const dotnet = process.env.PHASE41_DOTNET ?? ".tools/dotnet/dotnet";
const user = await fixtureUser();
const fixtures = [];
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let lock;

function run(args, expected = 0) {
  const result = spawnSync(dotnet, ["run", "--no-build", "--no-launch-profile",
    "--project", "backend/TomatoCare.Api", "--", "storage-maintenance", ...args], {
    cwd: root, timeout: 30_000, encoding: "utf8",
    env: { ...process.env,
      Maintenance__ConnectionString: `Host=127.0.0.1;Port=${process.env.PHASE41_DB_PORT ?? "54322"};Database=postgres;Username=postgres;Password=${process.env.PHASE41_PG_PASSWORD ?? "postgres"}`,
      Maintenance__SupabaseUrl: process.env.VITE_SUPABASE_URL, Maintenance__StorageKey: process.env.Supabase__SecretKey },
  });
  assert.equal(result.status, expected, result.stdout + result.stderr);
  return result.stdout;
}

function advisoryKey(id) {
  const bytes = Buffer.from(id.replaceAll("-", ""), "hex");
  const first = Buffer.from([bytes[3], bytes[2], bytes[1], bytes[0], bytes[5], bytes[4], bytes[7], bytes[6]]);
  return first.readBigInt64LE();
}

try {
  for (const inputs of [{ status: "pending", hours: 3, claim: true },
    { status: "deleting", hours: 1 }, { status: "pending", hours: 3, image: false },
    { status: "pending", claim: true }, { status: "completed", hours: 3 }]) {
    fixtures.push(await fixturePrediction(user.id, inputs));
  }
  const [expired, deleting, missing, recent, completed] = fixtures;
  const ids = fixtures.map(({ id }) => `--id=${id}`);
  run([...ids, "--apply"], 2);
  const report = run(ids);
  assert.match(report, /mode=dry-run candidates=3 pending=2 deleting=1 objects_present=2 objects_missing=1/);
  assert.equal(sql(`select count(*) from public.predictions where user_id=${uuid(user.id)}`), "5");
  assert.equal((await bucket.exists(expired.path)).data, true);

  lock = spawn("psql", ["-h", "127.0.0.1", "-p", process.env.PHASE41_DB_PORT ?? "54322", "-U", "postgres",
    "-d", "postgres", "-qAt", "-v", "ON_ERROR_STOP=1"], {
    env: { ...process.env, PGPASSWORD: process.env.PHASE41_PG_PASSWORD ?? "postgres" },
  });
  let locked = false;
  lock.stdout.on("data", (data) => { if (String(data).includes("ready")) locked = true; });
  lock.stdin.write(`select pg_advisory_lock(${advisoryKey(deleting.id)}); select 'ready';\n`);
  for (let attempt = 0; attempt < 20 && !locked; attempt++) await wait(100);
  assert.equal(locked, true);
  assert.match(run([...ids, "--apply", "--confirm-local", "--prune-expired-claims"]), /skipped=1 removed=2 failed=0 claims_pruned=1/);
  assert.equal((await bucket.exists(deleting.path)).data, true);
  lock.stdin.end();
  await once(lock, "close");
  lock = undefined;

  assert.match(run([...ids, "--apply", "--confirm-local"]), /skipped=0 removed=1 failed=0/);
  assert.match(run([...ids, "--apply", "--confirm-local"]), /candidates=0/);
  for (const row of [expired, deleting, missing]) {
    assert.equal(sql(`select count(*) from public.predictions where id=${uuid(row.id)}`), "0");
    assert.equal((await bucket.exists(row.path)).data, false);
  }
  for (const row of [recent, completed]) {
    assert.equal(sql(`select count(*) from public.predictions where id=${uuid(row.id)}`), "1");
    assert.equal((await bucket.exists(row.path)).data, true);
  }
  console.log("Phase 4.1 storage maintenance: dry-run, confirmation, missing objects, lock contention, retry, safe preservation and claim pruning passed.");
} finally {
  lock?.stdin.end();
  await cleanFixtureUser(user);
}
