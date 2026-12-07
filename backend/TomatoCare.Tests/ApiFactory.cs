using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.IdentityModel.Protocols;
using Microsoft.IdentityModel.Protocols.OpenIdConnect;
using Microsoft.IdentityModel.Tokens;
using TomatoCare.Api.Data;

namespace TomatoCare.Tests;

public sealed class ApiFactory : WebApplicationFactory<Program>
{
    private const string Issuer = "https://test.supabase.example/auth/v1";
    private readonly RSA _rsa = RSA.Create(2048);
    public Guid UserId { get; } = Guid.NewGuid();
    public Guid OtherId { get; } = Guid.NewGuid();
    public Guid AdminId { get; } = Guid.NewGuid();
    public Guid PredictionId { get; } = Guid.NewGuid();
    public Guid OtherPredictionId { get; } = Guid.NewGuid();

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        builder.UseSetting("Prediction:Mode", "mock");
        builder.ConfigureServices(services => services.PostConfigure<JwtBearerOptions>(
            JwtBearerDefaults.AuthenticationScheme, options =>
            {
                var configuration = new OpenIdConnectConfiguration { Issuer = Issuer };
                configuration.SigningKeys.Add(new RsaSecurityKey(_rsa.ExportParameters(false)) { KeyId = "test-key" });
                options.ConfigurationManager = new StaticConfigurationManager<OpenIdConnectConfiguration>(configuration);
                options.TokenValidationParameters.ValidIssuer = Issuer;
            }));
    }

    public async Task SeedAsync()
    {
        using var scope = Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<TomatoCareDb>();
        db.Profiles.AddRange(new Profile { Id = UserId }, new Profile { Id = OtherId },
            new Profile { Id = AdminId, Role = "admin" });
        var model = new AiModel { Id = Guid.NewGuid(), ModelName = "Test", Version = "1", TaskType = "classification" };
        db.AiModels.Add(model);
        db.Predictions.AddRange(
            new Prediction { Id = PredictionId, UserId = UserId, ModelId = model.Id, PredictedClass = "healthy" },
            new Prediction { Id = OtherPredictionId, UserId = OtherId, ModelId = model.Id, PredictedClass = "healthy" });
        await db.SaveChangesAsync();
    }

    public HttpClient SignedClient(Guid subject, string audience = "authenticated", bool expired = false,
        string issuer = Issuer, string algorithm = SecurityAlgorithms.RsaSha256)
    {
        var client = CreateClient();
        var now = DateTime.UtcNow;
        var token = new JwtSecurityToken(issuer, audience,
            [new Claim("sub", subject.ToString()), new Claim("role", "authenticated")],
            now.AddMinutes(-10), expired ? now.AddMinutes(-2) : now.AddMinutes(5),
            new SigningCredentials(new RsaSecurityKey(_rsa) { KeyId = "test-key" }, algorithm));
        client.DefaultRequestHeaders.Authorization =
            new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", new JwtSecurityTokenHandler().WriteToken(token));
        return client;
    }

    protected override void Dispose(bool disposing)
    {
        base.Dispose(disposing);
        if (disposing) _rsa.Dispose();
    }
}
