using System.Security.Claims;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Protocols;
using Microsoft.IdentityModel.Protocols.OpenIdConnect;
using Microsoft.IdentityModel.Tokens;
using TomatoCare.Api.Data;

namespace TomatoCare.Api.Infrastructure;

public static class Auth
{
    public static void AddTomatoCareAuth(this IServiceCollection services, IConfiguration configuration, SupabaseSettings? supabase)
    {
        var issuer = supabase?.Issuer ?? configuration["Supabase:JwtIssuer"]?.TrimEnd('/');
        var audience = configuration["Supabase:JwtAudience"] ?? "authenticated";
        if (!string.IsNullOrWhiteSpace(issuer) &&
            (!Uri.TryCreate(issuer, UriKind.Absolute, out var uri) || (uri.Scheme != "https" && supabase?.Url.IsLoopback != true) ||
             uri.AbsolutePath != "/auth/v1" || uri.UserInfo.Length + uri.Query.Length + uri.Fragment.Length != 0))
            throw new InvalidOperationException("Supabase:JwtIssuer must be an HTTPS URL ending in /auth/v1.");

        services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme).AddJwtBearer(options =>
        {
            options.MapInboundClaims = false;
            options.IncludeErrorDetails = false;
            options.TokenValidationParameters = new TokenValidationParameters
            {
                ValidateIssuerSigningKey = true,
                ValidateIssuer = true,
                ValidIssuer = issuer,
                ValidateAudience = true,
                ValidAudience = audience,
                ValidateLifetime = true,
                RequireSignedTokens = true,
                RequireExpirationTime = true,
                ValidAlgorithms = [SecurityAlgorithms.EcdsaSha256, SecurityAlgorithms.RsaSha256],
                ClockSkew = TimeSpan.FromSeconds(30),
            };
            if (!string.IsNullOrWhiteSpace(issuer))
            {
                var keysUrl = supabase is null ? new Uri($"{issuer}/.well-known/jwks.json")
                    : new Uri(supabase.TransportUrl, "/auth/v1/.well-known/jwks.json");
                options.ConfigurationManager = new ConfigurationManager<OpenIdConnectConfiguration>(
                    keysUrl.AbsoluteUri, new JwksRetriever(issuer), new HttpDocumentRetriever { RequireHttps = keysUrl.Scheme == "https" });
            }
            options.Events = new JwtBearerEvents
            {
                OnTokenValidated = context =>
                {
                    if (context.Principal?.FindFirstValue("role") != "authenticated" ||
                        string.Equals(context.Principal.FindFirstValue("is_anonymous"), "true", StringComparison.OrdinalIgnoreCase) ||
                        !Guid.TryParse(context.Principal.FindFirstValue("sub"), out var id) || id == Guid.Empty)
                        context.Fail("An authenticated user subject is required.");
                    return Task.CompletedTask;
                },
            };
        });
        services.AddAuthorizationBuilder().AddPolicy("Admin", policy =>
            policy.RequireAuthenticatedUser().AddRequirements(new AdminRequirement()));
        services.AddScoped<IAuthorizationHandler, AdminHandler>();
    }


    public static Guid UserId(this ClaimsPrincipal principal) => Guid.Parse(principal.FindFirstValue("sub")!);

    private sealed class JwksRetriever(string issuer) : IConfigurationRetriever<OpenIdConnectConfiguration>
    {
        public async Task<OpenIdConnectConfiguration> GetConfigurationAsync(
            string address, IDocumentRetriever retriever, CancellationToken cancellation)
        {
            var json = await retriever.GetDocumentAsync(address, cancellation);
            var configuration = new OpenIdConnectConfiguration { Issuer = issuer };
            foreach (var key in new JsonWebKeySet(json).GetSigningKeys()) configuration.SigningKeys.Add(key);
            return configuration;
        }
    }
}

public sealed class AdminRequirement : IAuthorizationRequirement;

public sealed class AdminHandler(TomatoCareDb db) : AuthorizationHandler<AdminRequirement>
{
    protected override async Task HandleRequirementAsync(AuthorizationHandlerContext context, AdminRequirement requirement)
    {
        if (context.User.Identity?.IsAuthenticated == true &&
            Guid.TryParse(context.User.FindFirstValue("sub"), out var id) &&
            await db.Profiles.AnyAsync(row => row.Id == id && row.Role == "admin"))
            context.Succeed(requirement);
    }
}
