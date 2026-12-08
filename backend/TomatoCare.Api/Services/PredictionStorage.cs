using System.Net;
using System.Net.Http.Headers;
using System.Text.Json;
using TomatoCare.Api.Infrastructure;

namespace TomatoCare.Api.Services;

public sealed class PredictionStorage(HttpClient client, SupabaseSettings? settings = null)
{
    public bool Available => settings is not null;
    public const int SignedUrlSeconds = 120;

    public async Task UploadAsync(string path, IFormFile file, string contentType, CancellationToken cancellation)
    {
        using var request = Request(HttpMethod.Post, $"object/{settings!.Bucket}/{path}");
        request.Headers.Add("x-upsert", "false");
        request.Content = new StreamContent(file.OpenReadStream());
        request.Content.Headers.ContentType = new MediaTypeHeaderValue(contentType);
        request.Headers.CacheControl = new CacheControlHeaderValue { NoStore = true, Private = true };
        using var response = await client.SendAsync(request, cancellation);
        if (response.IsSuccessStatusCode) return;
        if (response.StatusCode is HttpStatusCode.Conflict or HttpStatusCode.BadRequest)
        {
            using var lookup = Request(HttpMethod.Head, $"object/{settings.Bucket}/{path}");
            using var existing = await client.SendAsync(lookup, cancellation);
            if (existing.IsSuccessStatusCode) return; // The receipt fixes the owner, path and contents across retries.
        }
        throw new StorageUnavailableException();
    }

    public async Task DeleteAsync(string path, CancellationToken cancellation)
    {
        using var request = Request(HttpMethod.Delete, $"object/{settings!.Bucket}");
        request.Content = JsonContent.Create(new { prefixes = new[] { path } });
        using var response = await client.SendAsync(request, cancellation);
        if (!response.IsSuccessStatusCode) throw new StorageUnavailableException();
    }

    public async Task<bool> ExistsAsync(string path, CancellationToken cancellation)
    {
        using var request = Request(HttpMethod.Get, $"object/info/{settings!.Bucket}/{path}");
        using var response = await client.SendAsync(request, cancellation);
        if (response.IsSuccessStatusCode) return true;
        // Storage can return HTTP 400 with NoSuchKey for a missing object.
        if (response.StatusCode is HttpStatusCode.BadRequest or HttpStatusCode.NotFound)
        {
            try
            {
                using var body = await response.Content.ReadFromJsonAsync<JsonDocument>(cancellation);
                if (body?.RootElement.ValueKind == JsonValueKind.Object &&
                    body.RootElement.TryGetProperty("code", out var code) &&
                    code.ValueKind == JsonValueKind.String && code.GetString() == "NoSuchKey") return false;
            }
            catch (JsonException)
            {
                throw new StorageUnavailableException();
            }
        }
        throw new StorageUnavailableException();
    }

    public async Task<string> SignAsync(string path, CancellationToken cancellation)
    {
        using var request = Request(HttpMethod.Post, $"object/sign/{settings!.Bucket}/{path}");
        request.Content = JsonContent.Create(new { expiresIn = SignedUrlSeconds });
        using var response = await client.SendAsync(request, cancellation);
        if (!response.IsSuccessStatusCode) throw new StorageUnavailableException();
        using var json = await response.Content.ReadFromJsonAsync<JsonDocument>(cancellation);
        if (json is null || !json.RootElement.TryGetProperty("signedURL", out var value) ||
            value.GetString() is not { } signed || !signed.StartsWith($"/object/sign/{settings.Bucket}/{path}?token=", StringComparison.Ordinal))
            throw new StorageUnavailableException();
        return new Uri(settings.Url, "/storage/v1" + signed).AbsoluteUri;
    }

    private HttpRequestMessage Request(HttpMethod method, string endpoint)
    {
        var request = new HttpRequestMessage(method, new Uri(settings!.TransportUrl, "/storage/v1/" + endpoint));
        request.Headers.Add("apikey", settings.Secret);
        if (settings.Secret.StartsWith("eyJ", StringComparison.Ordinal))
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", settings.Secret);
        return request;
    }
}

public sealed class StorageUnavailableException : Exception;
