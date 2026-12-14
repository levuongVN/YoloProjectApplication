using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using SkiaSharp;
using TomatoCare.Api.Data;
using TomatoCare.Api.Services;
using Xunit;

namespace TomatoCare.Tests;

public sealed class ApiTests
{
    [Fact]
    public async Task HealthAndSwaggerExposeContract()
    {
        using var app = new ApiFactory();
        using var client = app.CreateClient();
        using var health = await client.GetAsync("/api/health");
        Assert.Equal(HttpStatusCode.OK, health.StatusCode);
        Assert.True(health.Headers.Contains("X-Correlation-ID"));
        var status = await health.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("mock", status.GetProperty("predictionMode").GetString());
        Assert.False(status.GetProperty("modelReady").GetBoolean());
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/api/health/live")).StatusCode);
        using var ready = await client.GetAsync("/api/health/ready");
        Assert.Equal(HttpStatusCode.ServiceUnavailable, ready.StatusCode);
        Assert.Equal("mock", (await ready.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("predictionMode").GetString());
        using var swagger = await client.GetAsync("/swagger/index.html");
        Assert.Equal(HttpStatusCode.OK, swagger.StatusCode);
        using var document = JsonDocument.Parse(await client.GetStringAsync("/openapi/v1.json"));
        var paths = document.RootElement.GetProperty("paths");
        Assert.True(paths.GetProperty("/api/predictions").GetProperty("post").GetProperty("requestBody")
            .GetProperty("content").TryGetProperty("multipart/form-data", out _));
        Assert.Equal("bearer", document.RootElement.GetProperty("components").GetProperty("securitySchemes")
            .GetProperty("Bearer").GetProperty("scheme").GetString());
        Assert.True(paths.GetProperty("/api/admin/dashboard").GetProperty("get").GetProperty("security")[0]
            .TryGetProperty("Bearer", out _));
    }

    [Theory]
    [InlineData(false, "model_missing")]
    [InlineData(true, "model_checksum_invalid")]
    public async Task UnavailableOnnxArtifactLeavesApiLiveAndDoesNotReturnMock(bool createInvalidFile, string code)
    {
        var path = Path.Combine(Path.GetTempPath(), $"tomatocare-{Guid.NewGuid():N}.onnx");
        try
        {
            if (createInvalidFile) await File.WriteAllBytesAsync(path, [1, 2, 3]);
            using var baseline = new ApiFactory();
            using var app = baseline.WithWebHostBuilder(builder =>
            {
                builder.UseSetting("Prediction:Mode", "onnx");
                builder.UseSetting("Prediction:ModelPath", path);
            });
            using var client = app.CreateClient();
            var health = await client.GetFromJsonAsync<JsonElement>("/api/health");
            Assert.Equal("onnx", health.GetProperty("predictionMode").GetString());
            Assert.False(health.GetProperty("modelLoaded").GetBoolean());
            Assert.False(health.GetProperty("modelReady").GetBoolean());
            Assert.Equal(code, health.GetProperty("failureCode").GetString());
            Assert.DoesNotContain(path, health.GetRawText());
            Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/api/health/live")).StatusCode);
            using var ready = await client.GetAsync("/api/health/ready");
            Assert.Equal(HttpStatusCode.ServiceUnavailable, ready.StatusCode);
            Assert.Equal(code, (await ready.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("failureCode").GetString());
            using var form = ImageForm(MakeImage(SKEncodedImageFormat.Png));
            using var result = await client.PostAsync("/api/predictions", form);
            Assert.Equal(HttpStatusCode.ServiceUnavailable, result.StatusCode);
            Assert.Equal(code, (await result.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("code").GetString());
        }
        finally { File.Delete(path); }
    }

    [Fact]
    public async Task DevelopmentStartsWithOnnxUnlessMockIsExplicitlySelected()
    {
        using var baseline = new WebApplicationFactory<Program>();
        using var app = baseline.WithWebHostBuilder(builder =>
        {
            builder.UseEnvironment("Development");
            builder.UseSetting("Prediction:ModelPath", Path.Combine(Path.GetTempPath(), $"{Guid.NewGuid():N}.onnx"));
        });
        using var client = app.CreateClient();
        var health = await client.GetFromJsonAsync<JsonElement>("/api/health");
        Assert.Equal("onnx", health.GetProperty("predictionMode").GetString());
        Assert.False(health.GetProperty("modelReady").GetBoolean());
        Assert.Equal("model_missing", health.GetProperty("failureCode").GetString());
    }

    [Theory]
    [InlineData(SKEncodedImageFormat.Png)]
    [InlineData(SKEncodedImageFormat.Jpeg)]
    [InlineData(SKEncodedImageFormat.Webp)]
    public async Task GuestCanAnalyzeRealImageWithoutPersistence(SKEncodedImageFormat format)
    {
        using var app = new ApiFactory();
        using var client = app.CreateClient();
        using var form = ImageForm(MakeImage(format));
        using var response = await client.PostAsync("/api/predictions", form);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var data = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("mock", data.GetProperty("mode").GetString());
        Assert.Equal(JsonValueKind.Null, data.GetProperty("id").ValueKind);
        Assert.Equal("classification", data.GetProperty("model").GetProperty("taskType").GetString());
        Assert.Equal(3, data.GetProperty("topPredictions").GetArrayLength());
        Assert.Empty(data.GetProperty("detections").EnumerateArray());
        using var scope = app.Services.CreateScope();
        Assert.Empty(scope.ServiceProvider.GetRequiredService<TomatoCareDb>().Predictions);
    }

    [Fact]
    public async Task BadContentOversizedAndMissingFilesReturnProblemDetails()
    {
        using var app = new ApiFactory();
        using var client = app.CreateClient();
        using var invalid = ImageForm([1, 2, 3]);
        using var bad = await client.PostAsync("/api/predictions", invalid);
        Assert.Equal(HttpStatusCode.BadRequest, bad.StatusCode);
        Assert.Equal("application/problem+json", bad.Content.Headers.ContentType?.MediaType);
        Assert.True((await bad.Content.ReadFromJsonAsync<JsonElement>()).TryGetProperty("traceId", out _));
        using var large = ImageForm(new byte[5 * 1024 * 1024 + 1]);
        using var oversized = await client.PostAsync("/api/predictions", large);
        Assert.Equal(HttpStatusCode.RequestEntityTooLarge, oversized.StatusCode);
        using var empty = new MultipartFormDataContent { { new StringContent("false"), "saveResult" } };
        using var missing = await client.PostAsync("/api/predictions", empty);
        Assert.Equal(HttpStatusCode.BadRequest, missing.StatusCode);
    }

    [Fact]
    public async Task SaveRequiresAuthenticationAndStorage()
    {
        using var app = new ApiFactory();
        using var guest = app.CreateClient();
        using var caller = app.SignedClient(app.UserId);
        using var first = ImageForm(MakeImage(SKEncodedImageFormat.Png), true);
        using var second = ImageForm(MakeImage(SKEncodedImageFormat.Png), true);
        Assert.Equal(HttpStatusCode.Unauthorized, (await guest.PostAsync("/api/predictions", first)).StatusCode);
        Assert.Equal(HttpStatusCode.NotImplemented, (await caller.PostAsync("/api/predictions", second)).StatusCode);
    }

    [Fact]
    public async Task HistoryAndFeedbackEnforceOwnershipAndAdminPolicy()
    {
        using var app = new ApiFactory();
        await app.SeedAsync();
        using var user = app.SignedClient(app.UserId);
        using var admin = app.SignedClient(app.AdminId);
        var index = await user.GetFromJsonAsync<JsonElement>("/api/predictions?query=healthy");
        Assert.Equal(1, index.GetProperty("total").GetInt32());
        Assert.False(index.GetProperty("items")[0].GetProperty("isLowConfidence").GetBoolean());
        Assert.Equal(HttpStatusCode.NotFound, (await user.GetAsync($"/api/predictions/{app.OtherPredictionId}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await user.DeleteAsync($"/api/predictions/{app.OtherPredictionId}")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await admin.GetAsync($"/api/predictions/{app.OtherPredictionId}")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await user.GetAsync("/api/admin/dashboard")).StatusCode);
        var dashboard = await admin.GetFromJsonAsync<JsonElement>("/api/admin/dashboard?period=7d");
        Assert.Equal(2, dashboard.GetProperty("totalPredictions").GetInt32());
        Assert.Equal(7, dashboard.GetProperty("byDay").GetArrayLength());
        Assert.Equal(2, dashboard.GetProperty("byDay").EnumerateArray().Sum(day => day.GetProperty("count").GetInt32()));
        Assert.Equal(HttpStatusCode.NotFound, (await user.PostAsJsonAsync("/api/feedbacks", new
        { predictionId = app.OtherPredictionId, isCorrect = false })).StatusCode);
        var feedback = new { predictionId = app.PredictionId, isCorrect = true };
        Assert.Equal(HttpStatusCode.Created, (await user.PostAsJsonAsync("/api/feedbacks", feedback)).StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, (await user.PostAsJsonAsync("/api/feedbacks", feedback)).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await user.DeleteAsync($"/api/predictions/{app.PredictionId}")).StatusCode);
        var adminFeedback = await admin.GetFromJsonAsync<JsonElement>("/api/admin/feedbacks");
        Assert.Equal(0, adminFeedback.GetProperty("total").GetInt32());
    }

    [Fact]
    public async Task HistoryMetadataAndCsvArePrivateAndPreservePrediction()
    {
        using var app = new ApiFactory();
        await app.SeedAsync();
        using (var scope = app.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<TomatoCareDb>();
            (await db.Predictions.FindAsync(app.PredictionId))!.Confidence = .87m;
            await db.SaveChangesAsync();
        }
        using var owner = app.SignedClient(app.UserId);
        using var admin = app.SignedClient(app.AdminId);
        using var guest = app.CreateClient();
        var route = $"/api/predictions/{app.PredictionId}";
        var original = await owner.GetFromJsonAsync<JsonElement>(route);
        var metadata = new { title = "Lá tầng dưới", personalNote = " =1+1,\"lá\"\r\nDòng hai" };
        Assert.Equal(HttpStatusCode.Unauthorized, (await guest.GetAsync("/api/predictions/export")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await admin.PutAsJsonAsync(route + "/metadata", metadata)).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await owner.PutAsJsonAsync(route + "/metadata", new { title = new string('x', 121) })).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await owner.PutAsJsonAsync(route + "/metadata", new { confidence = .01 })).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await owner.PutAsJsonAsync(route + "/metadata", metadata)).StatusCode);
        var detail = await owner.GetFromJsonAsync<JsonElement>(route);
        Assert.Equal(metadata.title, detail.GetProperty("title").GetString());
        Assert.Equal(original.GetProperty("confidence").GetDecimal(), detail.GetProperty("confidence").GetDecimal());
        var visibleToAdmin = await admin.GetFromJsonAsync<JsonElement>(route);
        Assert.Equal(JsonValueKind.Null, visibleToAdmin.GetProperty("personalNote").ValueKind);
        using var exported = await owner.GetAsync("/api/predictions/export?query=L%C3%A1+t%E1%BA%A7ng");
        Assert.Equal(HttpStatusCode.OK, exported.StatusCode);
        Assert.Equal("text/csv", exported.Content.Headers.ContentType?.MediaType);
        var csv = await exported.Content.ReadAsStringAsync();
        Assert.Contains(app.PredictionId.ToString(), csv);
        Assert.DoesNotContain(app.OtherPredictionId.ToString(), csv);
        Assert.Contains("\"'=1+1,\"\"lá\"\"\r\nDòng hai\"", csv);
    }

    [Theory]
    [InlineData("  @value", "\"'  @value\"")]
    [InlineData("\tRecipe", "\"'\tRecipe\"")]
    [InlineData("\rDòng mới", "\"'\rDòng mới\"")]
    [InlineData("\u0001-42", "\"'\u0001-42\"")]
    [InlineData(" \t+42", "\"' \t+42\"")]
    [InlineData("=42", "\"'=42\"")]
    [InlineData("\uFEFF＋1", "\"'\uFEFF＋1\"")]
    [InlineData("Việt, \"Nam\"\n🍅", "\"Việt, \"\"Nam\"\"\n🍅\"")]
    [InlineData("Lá cà chua", "\"Lá cà chua\"")]
    public void CsvNeutralizesSpreadsheetFormulaPrefixes(string input, string expected) =>
        Assert.Equal(expected, HistoryCsv.Escape(input));

    [Fact]
    public async Task AdminAnalyticsSeparateImagesBoxesAndPeriods()
    {
        using var app = new ApiFactory();
        await app.SeedAsync();
        using (var scope = app.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<TomatoCareDb>();
            var image = await db.Predictions.FindAsync(app.PredictionId);
            image!.Mode = "model";
            image.Detections = """
                [{"ClassName":"healthy"},{"ClassName":"healthy"},{"ClassName":"early_blight"}]
                """;
            var old = await db.Predictions.FindAsync(app.OtherPredictionId);
            old!.CreatedAt = DateTimeOffset.UtcNow.AddDays(-20);
            await db.SaveChangesAsync();
        }

        using var guest = app.CreateClient();
        using var admin = app.SignedClient(app.AdminId);
        using var user = app.SignedClient(app.UserId);
        Assert.Equal(HttpStatusCode.Unauthorized, (await guest.GetAsync("/api/admin/system")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await user.GetAsync("/api/admin/models")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await admin.GetAsync($"/api/predictions/{app.PredictionId}/image")).StatusCode);
        var dashboard = await admin.GetFromJsonAsync<JsonElement>("/api/admin/dashboard?period=7d&mode=model");
        Assert.Equal(2, dashboard.GetProperty("allSavedImages").GetInt32());
        Assert.Equal(1, dashboard.GetProperty("periodSavedImages").GetInt32());
        Assert.Equal(3, dashboard.GetProperty("periodBoxes").GetInt32());
        var healthy = dashboard.GetProperty("byDetectionClass").EnumerateArray().Single(item => item.GetProperty("className").GetString() == "healthy");
        Assert.Equal(1, healthy.GetProperty("images").GetInt32());
        Assert.Equal(2, healthy.GetProperty("boxes").GetInt32());
        var users = await admin.GetFromJsonAsync<JsonElement>("/api/admin/users?role=user&pageSize=1&page=2");
        Assert.Equal(2, users.GetProperty("total").GetInt32());
        Assert.Single(users.GetProperty("items").EnumerateArray());
        var status = await admin.GetFromJsonAsync<JsonElement>("/api/admin/system");
        Assert.False(status.GetProperty("prediction").GetProperty("modelReady").GetBoolean());
        Assert.Equal("not_checked", status.GetProperty("storage").GetString());
    }

    [Fact]
    public async Task AdminCannotRenameAnOfficialClass()
    {
        using var app = new ApiFactory();
        await app.SeedAsync();
        using var admin = app.SignedClient(app.AdminId);
        using var created = await admin.PostAsJsonAsync("/api/admin/diseases", new
        {
            className = "leaf_mold", displayNameVi = "Bệnh mốc lá", displayNameEn = "Leaf Mold",
            category = "fungal", description = "Mục thử nghiệm", isPublished = false,
        });
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        var id = (await created.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetGuid();
        using var reply = await admin.PutAsJsonAsync($"/api/admin/diseases/{id}", new
        {
            className = "different", displayNameVi = "Bệnh mốc lá", displayNameEn = "Leaf Mold",
            category = "fungal", description = "Mục thử nghiệm", isPublished = false,
        });
        Assert.Equal(HttpStatusCode.Conflict, reply.StatusCode);
        Assert.Equal("class_locked", (await reply.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("code").GetString());
    }

    [Fact]
    public async Task ProfileUpdateCannotSetRoleAndJwtValidatesAudienceAndExpiration()
    {
        using var app = new ApiFactory();
        await app.SeedAsync();
        using var user = app.SignedClient(app.UserId);
        using var expired = app.SignedClient(app.UserId, expired: true);
        using var wrongAudience = app.SignedClient(app.UserId, audience: "test-other");
        using var unrelatedIssuerKey = new ApiFactory();
        using var forged = unrelatedIssuerKey.SignedClient(app.UserId);
        using var wrongSignature = app.CreateClient();
        wrongSignature.DefaultRequestHeaders.Authorization = forged.DefaultRequestHeaders.Authorization;
        Assert.Equal(HttpStatusCode.Unauthorized, (await expired.GetAsync("/api/users/me")).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await wrongAudience.GetAsync("/api/users/me")).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await wrongSignature.GetAsync("/api/users/me")).StatusCode);
        using var updated = await user.PutAsJsonAsync("/api/users/me", new { fullName = "Sample", role = "admin" });
        Assert.Equal(HttpStatusCode.OK, updated.StatusCode);
        Assert.Equal("user", (await updated.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("role").GetString());
        Assert.Equal(HttpStatusCode.Forbidden, (await user.GetAsync("/api/admin/users")).StatusCode);
    }

    [Fact]
    public async Task JwtRequiresExpectedIssuerAlgorithmAndSubject()
    {
        using var app = new ApiFactory();
        using var wrongIssuer = app.SignedClient(app.UserId, issuer: "https://other.example.test/auth/v1");
        using var wrongAlgorithm = app.SignedClient(app.UserId, algorithm: "RS384");
        using var invalidSubject = app.SignedClient(Guid.Empty);
        foreach (var client in new[] { wrongIssuer, wrongAlgorithm, invalidSubject })
        {
            using var response = await client.GetAsync("/api/users/me");
            Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        }
    }

    [Fact]
    public async Task ProfileUrlsAndQueryLengthsAreValidated()
    {
        using var app = new ApiFactory();
        await app.SeedAsync();
        using var user = app.SignedClient(app.UserId);
        using var admin = app.SignedClient(app.AdminId);
        using var invalidUrl = await user.PutAsJsonAsync("/api/users/me", new
        {
            fullName = "Example",
            avatarUrl = "ftp://example.test/avatar.jpg"
        });
        Assert.Equal(HttpStatusCode.BadRequest, invalidUrl.StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest,
            (await admin.GetAsync("/api/admin/users?query=" + new string('a', 121))).StatusCode);
        using var ordinaryText = await user.PutAsJsonAsync("/api/users/me",
            new { fullName = "Lá < 5 cm & ẩm" });
        Assert.Equal(HttpStatusCode.OK, ordinaryText.StatusCode);
        Assert.Equal("Lá < 5 cm & ẩm",
            (await ordinaryText.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("fullName").GetString());
    }

    [Fact]
    public async Task PublishedCatalogRequiresReferencesAndCanBeUnpublished()
    {
        using var app = new ApiFactory();
        await app.SeedAsync();
        using var admin = app.SignedClient(app.AdminId);
        using var guest = app.CreateClient();
        var disease = new
        {
            className = "test_class",
            displayNameVi = "Ví dụ",
            displayNameEn = "Sample",
            description = "Catalog test",
            isPublished = true
        };
        Assert.Equal(HttpStatusCode.BadRequest, (await admin.PostAsJsonAsync("/api/admin/diseases", disease)).StatusCode);
        using var created = await admin.PostAsJsonAsync("/api/admin/diseases", new
        {
            disease.className,
            disease.displayNameVi,
            disease.displayNameEn,
            disease.description,
            disease.isPublished,
            referenceSources = new[] { new { title = "Example", url = "https://example.org/disease" } },
        });
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await guest.GetAsync("/api/diseases/test_class")).StatusCode);
        var id = (await created.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetGuid();
        Assert.Equal(HttpStatusCode.NoContent, (await admin.DeleteAsync($"/api/admin/diseases/{id}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await guest.GetAsync("/api/diseases/test_class")).StatusCode);
    }

    [Fact]
    public async Task PredictionRateLimitReturnsRetryAfter()
    {
        using var app = new ApiFactory();
        using var client = app.CreateClient();
        for (var index = 0; index < 10; index++)
        {
            using var form = ImageForm([1, 2, 3]);
            using var response = await client.PostAsync("/api/predictions", form);
            Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        }
        using var last = ImageForm([1, 2, 3]);
        using var limited = await client.PostAsync("/api/predictions", last);
        Assert.Equal(HttpStatusCode.TooManyRequests, limited.StatusCode);
        Assert.NotNull(limited.Headers.RetryAfter);
    }

    [Fact]
    public async Task LocalCorsAllowsViteOriginAndOmitsUnknownOrigins()
    {
        using var app = new ApiFactory();
        using var client = app.CreateClient();
        using var preflight = new HttpRequestMessage(HttpMethod.Options, "/api/predictions");
        preflight.Headers.Add("Origin", "http://127.0.0.1:5174");
        preflight.Headers.Add("Access-Control-Request-Method", "POST");
        using var accepted = await client.SendAsync(preflight);
        Assert.Equal("http://127.0.0.1:5174", Assert.Single(accepted.Headers.GetValues("Access-Control-Allow-Origin")));
        using var request = new HttpRequestMessage(HttpMethod.Get, "/api/health");
        request.Headers.Add("Origin", "https://unlisted.example");
        using var refused = await client.SendAsync(request);
        Assert.False(refused.Headers.Contains("Access-Control-Allow-Origin"));
    }

    [Fact]
    public void NpgsqlMapsHistoryAndUtcAggregation()
    {
        var options = new DbContextOptionsBuilder<TomatoCareDb>()
            .UseNpgsql("Host=localhost;Database=tomatocare").Options;
        using var db = new TomatoCareDb(options);
        var uid = Guid.NewGuid();
        var history = db.Predictions.Where(row => row.UserId == uid)
            .OrderByDescending(row => row.CreatedAt).Take(12).ToQueryString();
        Assert.Contains("public.predictions", history);
        Assert.Contains("user_id", history);
        var daily = db.Predictions.GroupBy(row => DateOnly.FromDateTime(row.CreatedAt.UtcDateTime))
            .Select(group => new { Day = group.Key, Count = group.Count() }).ToQueryString();
        Assert.Contains("GROUP BY", daily);
        Assert.Contains("UTC", daily, StringComparison.OrdinalIgnoreCase);
    }

    private static byte[] MakeImage(SKEncodedImageFormat format)
    {
        using var bitmap = new SKBitmap(16, 16);
        bitmap.Erase(SKColors.Green);
        using var data = bitmap.Encode(format, 90);
        return data.ToArray();
    }

    private static MultipartFormDataContent ImageForm(byte[] bytes, bool save = false)
    {
        var form = new MultipartFormDataContent();
        var content = new ByteArrayContent(bytes);
        content.Headers.ContentType = new("application/octet-stream");
        form.Add(content, "image", "test-image");
        form.Add(new StringContent(save ? "true" : "false"), "saveResult");
        return form;
    }
}
