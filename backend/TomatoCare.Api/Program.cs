using System.Net;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TomatoCare.Api.Data;
using TomatoCare.Api.Infrastructure;
using TomatoCare.Api.Services;

var builder = WebApplication.CreateBuilder(args);
var development = builder.Environment.IsDevelopment() || builder.Environment.IsEnvironment("Testing");
var connection = builder.Configuration.GetConnectionString("DefaultConnection");
if (string.IsNullOrWhiteSpace(connection) && !development)
    throw new InvalidOperationException("Configure ConnectionStrings:DefaultConnection outside Development or Testing.");

builder.Services.AddDbContext<TomatoCareDb>(options =>
{
    if (string.IsNullOrWhiteSpace(connection)) options.UseInMemoryDatabase("TomatoCare");
    else options.UseNpgsql(connection);
});
builder.Services.AddScoped<DiseaseCatalog>();
if (development) builder.Services.AddDataProtection().UseEphemeralDataProtectionProvider();
builder.Services.AddSingleton<ImageValidator>();
builder.Services.AddSingleton<IPredictionService, MockPredictionService>();
builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddTomatoCareAuth(builder.Configuration);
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
builder.Services.Configure<FormOptions>(options => options.MultipartBodyLengthLimit = ImageValidator.MaxRequestBytes);
builder.WebHost.ConfigureKestrel(options => options.Limits.MaxRequestBodySize = ImageValidator.MaxRequestBytes);
builder.Services.AddOpenApi(options => options.AddDocumentTransformer<BearerOpenApi>());
var origins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ??
    (development ? ["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:5174", "http://127.0.0.1:5174"] : []);
builder.Services.AddCors(options => options.AddDefaultPolicy(policy =>
    policy.WithOrigins(origins).WithMethods("GET", "POST", "PUT", "DELETE").AllowAnyHeader()
        .WithExposedHeaders("X-Correlation-ID", "Retry-After")));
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
app.Use(async (context, next) =>
{
    context.Response.Headers["X-Correlation-ID"] = context.TraceIdentifier;
    await next(context);
});
app.UseExceptionHandler();
app.UseStatusCodePages();
app.UseRouting();
app.UseCors();
app.UseAuthentication();
app.UseAuthorization();
app.UseRateLimiter();

if (development)
{
    app.MapOpenApi();
    app.UseSwaggerUI(options => options.SwaggerEndpoint("/openapi/v1.json", "TomatoCare API v1"));
}

app.MapGet("/api/health", () => TypedResults.Ok(new { status = "ok" })).WithTags("Health");
app.MapControllers();
app.Run();

public partial class Program;
