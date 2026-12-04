using System.Security.Cryptography;
using System.Text.Json;
using Microsoft.AspNetCore.DataProtection;
using TomatoCare.Api.Contracts;

namespace TomatoCare.Api.Services;

public sealed class PredictionReceipts(IDataProtectionProvider provider, TimeProvider clock)
{
    private readonly IDataProtector _protector = provider.CreateProtector("TomatoCare.PredictionReceipt.v1");

    public string Issue(Guid? owner, Guid intent, string imageHash, string mediaType, Guid? diseaseId, PredictionResponse result) =>
        _protector.Protect(JsonSerializer.Serialize(new PredictionReceipt(Guid.NewGuid(), owner, intent, imageHash,
            mediaType, diseaseId, clock.GetUtcNow().AddMinutes(20), result with { Receipt = null, Disease = null })));

    public PredictionReceipt? Read(string value, Guid owner, Guid intent)
    {
        try
        {
            var ticket = JsonSerializer.Deserialize<PredictionReceipt>(_protector.Unprotect(value));
            return ticket is not null && ticket.ExpiresAt > clock.GetUtcNow() && ticket.Intent == intent &&
                (ticket.Owner is null || ticket.Owner == owner) ? ticket : null;
        }
        catch (Exception error) when (error is CryptographicException or JsonException or FormatException)
        {
            return null;
        }
    }

    public static async Task<string> ImageHashAsync(IFormFile file, CancellationToken cancellation)
    {
        await using var stream = file.OpenReadStream();
        return Convert.ToHexString(await SHA256.HashDataAsync(stream, cancellation));
    }
}

public sealed record PredictionReceipt(Guid Id, Guid? Owner, Guid Intent, string ImageHash, string MediaType,
    Guid? DiseaseId, DateTimeOffset ExpiresAt, PredictionResponse Result);
