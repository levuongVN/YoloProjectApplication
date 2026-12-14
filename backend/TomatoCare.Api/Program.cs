using System.Net;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using TomatoCare.Api.Data;
using TomatoCare.Api.Contracts;
using TomatoCare.Api.Infrastructure;
using TomatoCare.Api.Services;
using TomatoCare.Api.Services.Onnx;

if (args.FirstOrDefault() == "storage-maintenance")
{
    Environment.ExitCode = await StorageMaintenance.RunAsync(args[1..]);
    return;
}
var builder = WebApplication.CreateBuilder(args);
var development = builder.Environment.IsDevelopment() || builder.Environment.IsEnvironment("Testing");
var connection = builder.Configuration.GetConnectionString("DefaultConnection");
var databaseMode = builder.Configuration["Database:Mode"];
var postgres = databaseMode == "postgres";
if (postgres && string.IsNullOrWhiteSpace(connection) ||
    !postgres && (databaseMode != "demo" || !development || !string.IsNullOrWhiteSpace(connection)))
    throw new InvalidOperationException("Configure Database:Mode and DefaultConnection for PostgreSQL, or use demo in local Development/Testing without a connection string.");
var supabase = SupabaseSettings.Load(builder.Configuration, development, postgres);
if (postgres) await SupabaseSettings.VerifyRuntimeAsync(connection!);

builder.Services.AddHttpContextAccessor();
builder.Services.AddScoped<DatabaseIdentity>();
var demoDatabase = new InMemoryDatabaseRoot();
builder.Services.AddDbContext<TomatoCareDb>((services, options) =>
{
    if (postgres) options.UseNpgsql(connection).AddInterceptors(services.GetRequiredService<DatabaseIdentity>());
    else options.UseInMemoryDatabase("TomatoCare", demoDatabase);
});
builder.Services.AddScoped<DiseaseCatalog>();
var protection = builder.Services.AddDataProtection().SetApplicationName("TomatoCare.Api");
if (!postgres) protection.UseEphemeralDataProtectionProvider();
else if (builder.Configuration["DataProtection:KeysPath"] is { Length: > 0 } keysPath)
{
    if (!Path.IsPathFullyQualified(keysPath))
        throw new InvalidOperationException("DataProtection:KeysPath must be an absolute directory path.");
    protection.PersistKeysToFileSystem(Directory.CreateDirectory(keysPath));
}
var proxyAddress = builder.Configuration["ReverseProxy:KnownProxy"];
if (!string.IsNullOrEmpty(proxyAddress))
{
    if (!IPAddress.TryParse(proxyAddress, out var proxy))
        throw new InvalidOperationException("ReverseProxy:KnownProxy must be a single IP address.");
    builder.Services.Configure<ForwardedHeadersOptions>(options =>
    {
        options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
        options.KnownIPNetworks.Clear();
        options.KnownProxies.Clear();
        options.KnownProxies.Add(proxy);
        options.ForwardLimit = 1;
        options.RequireHeaderSymmetry = true;
    });
}
builder.Services.AddSingleton<PredictionReceipts>();
builder.Services.AddScoped<SavedPredictions>();
builder.Services.AddHttpClient<PredictionStorage>(client => client.Timeout = TimeSpan.FromSeconds(10))
    .ConfigurePrimaryHttpMessageHandler(() => new HttpClientHandler { AllowAutoRedirect = false }).RemoveAllLoggers();
builder.Services.AddHttpClient<SupabaseHealth>().ConfigurePrimaryHttpMessageHandler(() =>
    new HttpClientHandler { AllowAutoRedirect = false }).RemoveAllLoggers();
if (supabase is not null) builder.Services.AddSingleton(supabase);
builder.Services.AddSingleton<ImageValidator>();
var predictionMode = builder.Configuration["Prediction:Mode"] ?? "onnx";
if (predictionMode == "onnx") builder.Services.AddSingleton<IPredictionService, OnnxPredictionService>();
else if (predictionMode == "mock" && development) builder.Services.AddSingleton<IPredictionService, MockPredictionService>();
else throw new InvalidOperationException("Prediction:Mode must be onnx, or mock in Development/Testing.");
builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddTomatoCareAuth(builder.Configuration, supabase);
builder.Services.AddControllers().ConfigureApiBehaviorOptions(options =>
{
    options.InvalidModelStateResponseFactory = context =>
    {
        var details = new ValidationProblemDetails(context.ModelState)
        {
            Status = 400,
            Title = "Dữ liệu gửi lên không hợp lệ.",
        };
        details.Extensions["traceId"] = context.HttpContext.TraceIdentifier;
        return new BadRequestObjectResult(details) { ContentTypes = { "application/problem+json" } };
    };
});
builder.Services.AddProblemDetails(options => options.CustomizeProblemDetails = context =>
    context.ProblemDetails.Extensions["traceId"] = context.HttpContext.TraceIdentifier);
builder.Services.Configure<FormOptions>(options =>
{
    options.MultipartBodyLengthLimit = ImageValidator.MaxRequestBytes;
    options.ValueLengthLimit = SavePredictionUpload.MaxReceiptCharacters;
});
builder.WebHost.ConfigureKestrel(options => options.Limits.MaxRequestBodySize = ImageValidator.MaxRequestBytes);
builder.Services.AddOpenApi(options => options.AddDocumentTransformer<BearerOpenApi>());
var origins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ??
    (development ? ["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:5174", "http://127.0.0.1:5174"] : []);
builder.Services.AddCors(options => options.AddDefaultPolicy(policy =>
    policy.WithOrigins(origins).WithMethods("GET", "POST", "PUT", "DELETE").AllowAnyHeader()
        .WithExposedHeaders("X-Correlation-ID", "Retry-After", "X-History-Export-Truncated")));
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.OnRejected = async (context, cancellation) =>
    {
        if (context.Lease.TryGetMetadata(MetadataName.RetryAfter, out var delay))
            context.HttpContext.Response.Headers.RetryAfter = Math.Ceiling(delay.TotalSeconds)
                .ToString(System.Globalization.CultureInfo.InvariantCulture);
        await Results.Problem(statusCode: 429, title: "Bạn đã gửi quá nhiều ảnh. Vui lòng thử lại sau.")
            .ExecuteAsync(context.HttpContext);
    };
    options.AddPolicy("prediction", context =>
    {
        var ip = context.Connection.RemoteIpAddress;
        var key = ip is { IsIPv4MappedToIPv6: true } ? ip.MapToIPv4() : ip ?? IPAddress.None;
        return RateLimitPartition.GetFixedWindowLimiter(key, _ => new FixedWindowRateLimiterOptions
        {
            PermitLimit = 10,
            Window = TimeSpan.FromMinutes(1),
        });
    });
});

var app = builder.Build();
if (!string.IsNullOrEmpty(proxyAddress)) app.UseForwardedHeaders();
var onnx = app.Services.GetRequiredService<IPredictionService>() as OnnxPredictionService;
app.Use(async (context, next) =>
{
    context.Response.Headers["X-Content-Type-Options"] = "nosniff";
    context.Response.Headers["Referrer-Policy"] = "no-referrer";
    context.Response.Headers["X-Frame-Options"] = "DENY";
    context.Response.Headers["X-Correlation-ID"] = context.TraceIdentifier;
    await next(context);
});
app.UseExceptionHandler();
app.UseStatusCodePages();
app.UseRouting();
app.UseCors();
app.UseAuthentication();
app.Use(async (context, next) =>
{
    if (context.User.Identity?.IsAuthenticated == true) context.Response.Headers.CacheControl = "no-store";
    await next(context);
});
if (postgres) app.UseMiddleware<ActiveAccountMiddleware>();
app.UseAuthorization();
app.UseRateLimiter();

if (development)
{
    app.MapOpenApi();
    app.UseSwaggerUI(options => options.SwaggerEndpoint("/openapi/v1.json", "TomatoCare API v1"));
}

app.MapGet("/api/health", () => TypedResults.Ok(onnx?.Health ??
    new PredictionHealth("ok", "mock", false, false, null, null))).WithTags("Health");
app.MapGet("/api/health/live", () => TypedResults.Ok(new { status = "ok" })).WithTags("Health");
app.MapGet("/api/health/ready", () =>
{
    var health = onnx?.Health ?? new PredictionHealth("ok", "mock", false, false, null, null);
    var ready = health is { PredictionMode: "onnx", ModelLoaded: true, ModelReady: true };
    return Results.Json(health, statusCode: ready ? StatusCodes.Status200OK : StatusCodes.Status503ServiceUnavailable);
}).WithTags("Health");
app.MapControllers();
app.Run();

public partial class Program;
