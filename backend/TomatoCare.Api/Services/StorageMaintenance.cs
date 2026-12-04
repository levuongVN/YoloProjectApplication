using System.Data;
using Npgsql;
using TomatoCare.Api.Infrastructure;

namespace TomatoCare.Api.Services;

public static class StorageMaintenance
{
    private const string Eligible = """
        (p.status = 'deleting' or (
            p.status = 'pending' and p.created_at < now() - interval '1 hour'
            and not exists (select 1 from tomatocare_private.prediction_receipts c
                where c.id = p.id and c.expires_at >= now() - interval '1 hour')))
        """;
    private const string ExpiredClaim = """
        c.expires_at < now() - interval '1 hour'
        and not exists (select 1 from public.predictions p where p.id = c.id)
        """;

    public static async Task<int> RunAsync(string[] args)
    {
        if (args.Contains("--help"))
        {
            Console.WriteLine("storage-maintenance [--id=<uuid>] [--apply --confirm-local] [--prune-expired-claims]");
            return 0;
        }
        var apply = args.Contains("--apply");
        var prune = args.Contains("--prune-expired-claims");
        var ids = new List<Guid>();
        foreach (var arg in args.Where(arg => arg.StartsWith("--id=", StringComparison.Ordinal)))
        {
            if (!Guid.TryParseExact(arg[5..], "D", out var id)) return 2;
            ids.Add(id);
        }
        if (args.Any(arg => arg is not ("--apply" or "--confirm-local" or "--prune-expired-claims") &&
                !arg.StartsWith("--id=", StringComparison.Ordinal)) ||
            apply != args.Contains("--confirm-local"))
        {
            Console.Error.WriteLine("Use --help. Apply requires both --apply and --confirm-local.");
            return 2;
        }

        try
        {
            var dsn = new NpgsqlConnectionStringBuilder(Environment.GetEnvironmentVariable("Maintenance__ConnectionString"));
            var url = new Uri(Environment.GetEnvironmentVariable("Maintenance__SupabaseUrl") ?? "");
            var key = Environment.GetEnvironmentVariable("Maintenance__StorageKey");
            if (dsn.Host != "127.0.0.1" || url.Scheme != "http" || url.Host != "127.0.0.1" ||
                url.AbsolutePath != "/" || url.UserInfo.Length + url.Query.Length + url.Fragment.Length != 0 ||
                key is null || !key.StartsWith("sb_secret_", StringComparison.Ordinal))
            {
                Console.Error.WriteLine("Configure the separate maintenance connection and local server key. Phase 4.1 accepts IPv4 loopback only.");
                return 2;
            }

            dsn.CommandTimeout = 10;
            await using var db = new NpgsqlConnection(dsn.ConnectionString);
            await db.OpenAsync();
            await using (var check = new NpgsqlCommand("""
                select current_user <> 'tomatocare_runtime' and
                  not pg_has_role(current_user, 'tomatocare_runtime', 'USAGE')
                """, db))
            {
                // The Supabase local migration owner can optionally SET ROLE for the SQL tests.
                // Membership with inheritance is acceptable only for the table owner.
                if (await check.ExecuteScalarAsync() is not true)
                {
                    await using var owner = new NpgsqlCommand("""
                        select pg_get_userbyid(relowner) = current_user
                        from pg_class where oid = 'public.predictions'::regclass
                        """, db);
                    if (await owner.ExecuteScalarAsync() is not true)
                    {
                        Console.Error.WriteLine("Use a separate maintenance account, not the API runtime account.");
                        return 2;
                    }
                }
            }
            using var client = new HttpClient(new HttpClientHandler { AllowAutoRedirect = false }) { Timeout = TimeSpan.FromSeconds(12) };
            var storage = new PredictionStorage(client, new(url, "", "prediction-images", key));
            var candidates = new List<Guid>();
            await using (var list = new NpgsqlCommand($"select p.id from public.predictions p where {Eligible} and (cardinality($1) = 0 or p.id = any($1)) order by p.created_at, p.id", db))
            {
                list.Parameters.AddWithValue(ids.ToArray());
                await using var rows = await list.ExecuteReaderAsync();
                while (await rows.ReadAsync()) candidates.Add(rows.GetGuid(0));
            }

            int pending = 0, deleting = 0, present = 0, missing = 0, skipped = 0, removed = 0, failed = 0;
            foreach (var id in candidates)
            {
                try
                {
                    await using var transaction = await db.BeginTransactionAsync();
                    await using var gate = new NpgsqlCommand("select pg_try_advisory_xact_lock($1)", db, transaction);
                    gate.Parameters.AddWithValue(SavedPredictions.LockKey(id));
                    if (await gate.ExecuteScalarAsync() is not true) { skipped++; continue; }

                    string status, path;
                    Guid owner;
                    await using (var claim = new NpgsqlCommand(
                        $"select p.status, p.image_path, p.user_id from public.predictions p where p.id = $1 and {Eligible} for update", db, transaction))
                    {
                        claim.Parameters.AddWithValue(id);
                        await using var row = await claim.ExecuteReaderAsync(CommandBehavior.SingleRow);
                        if (!await row.ReadAsync()) { skipped++; continue; }
                        status = row.GetString(0);
                        path = row.GetString(1);
                        owner = row.GetGuid(2);
                    }
                    if (status == "pending") pending++; else deleting++;
                    if (path != $"{owner:D}/{id:D}/original.jpg" && path != $"{owner:D}/{id:D}/original.png" &&
                        path != $"{owner:D}/{id:D}/original.webp") throw new InvalidOperationException();

                    var exists = await storage.ExistsAsync(path, CancellationToken.None);
                    if (exists) present++; else missing++;
                    if (!apply) continue;
                    if (exists) await storage.DeleteAsync(path, CancellationToken.None);
                    await using var remove = new NpgsqlCommand(
                        "delete from public.predictions where id = $1 and status in ('pending', 'deleting')", db, transaction);
                    remove.Parameters.AddWithValue(id);
                    if (await remove.ExecuteNonQueryAsync() != 1) throw new InvalidOperationException();
                    await transaction.CommitAsync();
                    removed++;
                }
                catch (Exception error) when (error is NpgsqlException or HttpRequestException or StorageUnavailableException or
                    OperationCanceledException or InvalidOperationException)
                {
                    failed++;
                }
            }
            await using var claims = new NpgsqlCommand(apply && prune
                ? $"delete from tomatocare_private.prediction_receipts c where {ExpiredClaim} and (cardinality($1) = 0 or c.id = any($1))"
                : $"select count(*) from tomatocare_private.prediction_receipts c where {ExpiredClaim} and (cardinality($1) = 0 or c.id = any($1))", db);
            claims.Parameters.AddWithValue(ids.ToArray());
            var claimCount = apply && prune ? await claims.ExecuteNonQueryAsync() : (long)(await claims.ExecuteScalarAsync())!;
            Console.WriteLine($"mode={(apply ? "apply" : "dry-run")} candidates={candidates.Count} pending={pending} deleting={deleting} objects_present={present} objects_missing={missing} skipped={skipped} removed={removed} failed={failed} {(apply && prune ? "claims_pruned" : "claims_eligible")}={claimCount}");
            return failed == 0 ? 0 : 1;
        }
        catch (Exception error) when (error is NpgsqlException or ArgumentException or FormatException or InvalidOperationException)
        {
            Console.Error.WriteLine("Storage maintenance could not start. Check the local configuration and maintenance permissions.");
            return 1;
        }
    }
}
