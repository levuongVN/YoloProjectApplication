using Npgsql;

namespace TomatoCare.Api.Infrastructure;

public sealed record SupabaseSettings(Uri Url, string Issuer, string Bucket, string Secret)
{
    public static SupabaseSettings? Load(IConfiguration config, bool development, bool postgres)
    {
        if (!postgres) return null;
        var connection = new NpgsqlConnectionStringBuilder(config.GetConnectionString("DefaultConnection"));
        if (connection.NoResetOnClose || string.IsNullOrWhiteSpace(connection.Username))
            throw new InvalidOperationException("PostgreSQL requires a runtime username and pooled connection reset.");

        if (!Uri.TryCreate(config["Supabase:Url"], UriKind.Absolute, out var url) ||
            url.AbsolutePath != "/" || url.UserInfo.Length + url.Query.Length + url.Fragment.Length != 0 ||
            (url.Scheme != "https" && !(development && url.IsLoopback && url.Scheme == "http")))
            throw new InvalidOperationException("Supabase:Url must be the project base URL over HTTPS or local development loopback.");

        var issuer = url.GetLeftPart(UriPartial.Authority) + "/auth/v1";
        if (config["Supabase:JwtIssuer"] is { Length: > 0 } configured && configured.TrimEnd('/') != issuer)
            throw new InvalidOperationException("Supabase:JwtIssuer must match the configured project's Auth endpoint.");
        var bucket = config["Supabase:StorageBucket"] ?? "prediction-images";
        if (bucket != "prediction-images")
            throw new InvalidOperationException("Supabase:StorageBucket must match the private bucket from the migration.");
        var key = config["Supabase:SecretKey"];
        if (string.IsNullOrWhiteSpace(key) || !(key.StartsWith("sb_secret_", StringComparison.Ordinal) ||
            development && url.IsLoopback && key.StartsWith("eyJ", StringComparison.Ordinal)))
            throw new InvalidOperationException("Configure a server-only Supabase secret key.");
        return new(url, issuer, bucket, key);
    }

    public static async Task VerifyRuntimeAsync(string connectionString)
    {
        var settings = new NpgsqlConnectionStringBuilder(connectionString) { Timeout = 5, CommandTimeout = 5 };
        await using var connection = new NpgsqlConnection(settings.ConnectionString);
        try
        {
            await connection.OpenAsync();
            await using var command = new NpgsqlCommand("""
                select not r.rolsuper and not r.rolbypassrls
                  and pg_has_role(current_user, 'tomatocare_runtime', 'USAGE')
                  and exists (select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
                    where n.nspname = 'public' and c.relname = 'predictions' and c.relrowsecurity
                      and c.relowner <> r.oid)
                from pg_roles r where r.rolname = current_user
                """, connection);
            if (await command.ExecuteScalarAsync() is not true)
                throw new InvalidOperationException("PostgreSQL requires the restricted Phase 4 runtime role and applied migrations.");
        }
        catch (NpgsqlException)
        {
            throw new InvalidOperationException("Could not verify the PostgreSQL runtime connection. Check the credentials, TLS and Phase 4 migrations.");
        }
    }
}
