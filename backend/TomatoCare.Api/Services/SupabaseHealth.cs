using System.Diagnostics;
using System.Net.Http.Headers;
using System.Text.Json;
using TomatoCare.Api.Infrastructure;

namespace TomatoCare.Api.Services;

public sealed record ServiceCheck(string Status, DateTimeOffset? CheckedAt, double? ResponseTimeMs, string? FailureCode)
{
    public static ServiceCheck NotChecked { get; } = new("not_checked", null, null, null);

    public static async Task<ServiceCheck> MeasureAsync(TimeProvider clock, string service,
        Func<CancellationToken, Task<bool>> check, CancellationToken cancellation)
    {
        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(cancellation);
        timeout.CancelAfter(TimeSpan.FromSeconds(3));
        var started = Stopwatch.GetTimestamp();
        string? failure;
        try
        {
            failure = await check(timeout.Token) ? null : service + "_unavailable";
        }
        catch (OperationCanceledException) when (!cancellation.IsCancellationRequested)
        {
            failure = service + "_timeout";
        }
        catch (Exception error) when (error is HttpRequestException or JsonException or Npgsql.NpgsqlException or TimeoutException)
        {
            failure = service + "_unavailable";
        }
        cancellation.ThrowIfCancellationRequested();
        return new(failure is null ? "available" : "unavailable", clock.GetUtcNow(),
            Math.Round(Stopwatch.GetElapsedTime(started).TotalMilliseconds, 2), failure);
    }
}

public sealed class SupabaseHealth(HttpClient client, TimeProvider clock, SupabaseSettings? settings = null)
{
    public Task<ServiceCheck> AuthAsync(CancellationToken cancellation) =>
        CheckAsync("auth", "/auth/v1/health", body =>
            body.TryGetProperty("version", out var version) && version.ValueKind == JsonValueKind.String, cancellation);

    public Task<ServiceCheck> StorageAsync(CancellationToken cancellation) =>
        CheckAsync("storage", $"/storage/v1/bucket/{settings?.Bucket}", body =>
            body.TryGetProperty("id", out var id) && id.ValueKind == JsonValueKind.String && id.GetString() == settings?.Bucket &&
            body.TryGetProperty("public", out var isPublic) && isPublic.ValueKind == JsonValueKind.False, cancellation);

    private Task<ServiceCheck> CheckAsync(string service, string path, Func<JsonElement, bool> validate,
        CancellationToken cancellation)
    {
        if (settings is null) return Task.FromResult(ServiceCheck.NotChecked);
        return ServiceCheck.MeasureAsync(clock, service, async token =>
        {
            using var request = new HttpRequestMessage(HttpMethod.Get, new Uri(settings.TransportUrl, path));
            request.Headers.Add("apikey", settings.Secret);
            if (settings.Secret.StartsWith("eyJ", StringComparison.Ordinal))
                request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", settings.Secret);
            using var response = await client.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, token);
            if (!response.IsSuccessStatusCode) return false;
            using var body = await response.Content.ReadFromJsonAsync<JsonDocument>(token);
            return body?.RootElement.ValueKind == JsonValueKind.Object && validate(body.RootElement);
        }, cancellation);
    }
}
