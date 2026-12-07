using System.Net;
using System.Text;
using TomatoCare.Api.Infrastructure;
using TomatoCare.Api.Services;
using Xunit;

namespace TomatoCare.Tests;

public sealed class SupabaseHealthTests
{
    private static readonly SupabaseSettings Settings = new(
        new Uri("https://example.test"), "https://example.test/auth/v1", "prediction-images", "sb_secret_test-only");

    [Fact]
    public async Task ChecksAuthAndPrivateBucketUsingReadOnlyRequests()
    {
        using var client = new HttpClient(new Reply(request =>
        {
            Assert.Equal(HttpMethod.Get, request.Method);
            Assert.True(request.Headers.Contains("apikey"));
            return Json(HttpStatusCode.OK, request.RequestUri?.AbsolutePath switch
            {
                "/auth/v1/health" => """{"version":"v1"}""",
                "/storage/v1/bucket/prediction-images" => """{"id":"prediction-images","public":false}""",
                _ => throw new InvalidOperationException("Unexpected probe route.")
            });
        }));
        var health = new SupabaseHealth(client, TimeProvider.System, Settings);
        foreach (var check in new[] { await health.AuthAsync(default), await health.StorageAsync(default) })
        {
            Assert.Equal("available", check.Status);
            Assert.NotNull(check.CheckedAt);
            Assert.True(check.ResponseTimeMs >= 0);
            Assert.Null(check.FailureCode);
        }
    }

    [Theory]
    [InlineData(HttpStatusCode.ServiceUnavailable, "{}")]
    [InlineData(HttpStatusCode.OK, "malformed")]
    [InlineData(HttpStatusCode.OK, """{"id":"prediction-images","public":true}""")]
    public async Task UnhealthyStorageUsesSafeFailureCode(HttpStatusCode status, string json)
    {
        using var client = new HttpClient(new Reply(_ => Json(status, json)));
        var check = await new SupabaseHealth(client, TimeProvider.System, Settings).StorageAsync(default);
        Assert.Equal("unavailable", check.Status);
        Assert.Equal("storage_unavailable", check.FailureCode);
    }

    [Fact]
    public async Task UnconfiguredAndCancelledChecksKeepTheirMeaning()
    {
        using var client = new HttpClient(new Reply(_ => throw new InvalidOperationException("No request expected.")));
        Assert.Equal(ServiceCheck.NotChecked, await new SupabaseHealth(client, TimeProvider.System).StorageAsync(default));
        var cancellation = new CancellationToken(true);
        await Assert.ThrowsAnyAsync<OperationCanceledException>(() =>
            new SupabaseHealth(client, TimeProvider.System, Settings).AuthAsync(cancellation));
    }

    private static HttpResponseMessage Json(HttpStatusCode status, string json) =>
        new(status) { Content = new StringContent(json, Encoding.UTF8, "application/json") };

    private sealed class Reply(Func<HttpRequestMessage, HttpResponseMessage> handler) : HttpMessageHandler
    {
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            cancellationToken.ThrowIfCancellationRequested();
            return Task.FromResult(handler(request));
        }
    }
}
