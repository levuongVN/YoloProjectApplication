using System.Buffers.Binary;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using TomatoCare.Api.Contracts;
using TomatoCare.Api.Data;

namespace TomatoCare.Api.Services;

public sealed class SavedPredictions(TomatoCareDb db, PredictionStorage storage, TimeProvider clock)
{
    public async Task<int> SaveAsync(PredictionReceipt receipt, Guid user, IFormFile image)
    {
        using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(35));
        var cancellation = timeout.Token;
        var acquired = await LockAsync(receipt.Id, cancellation);
        try
        {
            if (!acquired) return 423;
            var row = await db.Predictions.SingleOrDefaultAsync(item => item.Id == receipt.Id && item.UserId == user, cancellation);
            if (row?.Status == "completed") return 200;
            if (row?.Status == "deleting") return 409;
            if (row is null)
            {
                if (await db.ReceiptClaims.AnyAsync(item => item.Id == receipt.Id, cancellation)) return 409;
                if (!await db.Profiles.AnyAsync(item => item.Id == user, cancellation)) return 409;
                var result = receipt.Result;
                var model = await db.AiModels.SingleOrDefaultAsync(item =>
                    item.ModelName == result.Model.Name && item.Version == result.Model.Version &&
                    item.TaskType == result.Model.TaskType, cancellation);
                if (model is null) return 503;
                var extension = receipt.MediaType switch { "image/jpeg" => "jpg", "image/png" => "png", _ => "webp" };
                row = new Prediction
                {
                    Id = receipt.Id, UserId = user, DiseaseId = receipt.DiseaseId, ModelId = model.Id,
                    ImagePath = $"{user:D}/{receipt.Id:D}/original.{extension}", PredictedClass = result.Prediction?.ClassName,
                    Confidence = (decimal?)result.Prediction?.Confidence,
                    IsLowConfidence = result.Prediction?.IsLowConfidence ?? false,
                    Mode = result.Mode, InferenceTimeMs = (int)Math.Round(result.InferenceTimeMs),
                    TopPredictions = JsonSerializer.Serialize(result.TopPredictions),
                    Detections = JsonSerializer.Serialize(result.Detections),
                    ImageWidth = result.ImageWidth, ImageHeight = result.ImageHeight,
                    Status = "pending", CreatedAt = clock.GetUtcNow(),
                };
                db.ReceiptClaims.Add(new ReceiptClaim { Id = row.Id, UserId = user, ExpiresAt = receipt.ExpiresAt });
                db.Predictions.Add(row);
                try { await db.SaveChangesAsync(cancellation); }
                catch (DbUpdateException error) when (error.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation })
                {
                    return 409;
                }
            }

            // The durable pending row identifies the object even if the upload or its response is interrupted.
            await storage.UploadAsync(row.ImagePath!, image, receipt.MediaType, cancellation);
            row.Status = "completed";
            await db.SaveChangesAsync(cancellation);
            return 200;
        }
        finally { await UnlockAsync(receipt.Id, acquired); }
    }

    public async Task<int> DeleteAsync(Guid id, Guid user)
    {
        using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(35));
        var cancellation = timeout.Token;
        var acquired = await LockAsync(id, cancellation);
        try
        {
            if (!acquired) return 409;
            var row = await db.Predictions.SingleOrDefaultAsync(item => item.Id == id && item.UserId == user, cancellation);
            if (row is null)
                return await db.ReceiptClaims.AnyAsync(item => item.Id == id && item.UserId == user, cancellation) ? 204 : 404;
            if (row.ImagePath is not null)
            {
                if (!storage.Available) return 503;
                row.Status = "deleting";
                await db.SaveChangesAsync(cancellation);
                await storage.DeleteAsync(row.ImagePath, cancellation);
            }
            var feedback = await db.Feedbacks.SingleOrDefaultAsync(item => item.PredictionId == id && item.UserId == user, cancellation);
            if (feedback is not null) db.Feedbacks.Remove(feedback);
            db.Predictions.Remove(row);
            await db.SaveChangesAsync(cancellation);
            return 204;
        }
        finally { await UnlockAsync(id, acquired); }
    }

    internal static long LockKey(Guid id) => BinaryPrimitives.ReadInt64LittleEndian(id.ToByteArray());

    private async Task<bool> LockAsync(Guid id, CancellationToken cancellation)
    {
        if (!db.Database.IsRelational()) return true;
        await db.Database.OpenConnectionAsync(cancellation);
        try
        {
            return await db.Database.SqlQuery<bool>($"select pg_try_advisory_lock({LockKey(id)}) as \"Value\"")
                .SingleAsync(cancellation);
        }
        catch
        {
            await db.Database.CloseConnectionAsync();
            throw;
        }
    }

    private async Task UnlockAsync(Guid id, bool acquired)
    {
        if (!db.Database.IsRelational()) return;
        try
        {
            if (acquired && db.Database.GetDbConnection().State == System.Data.ConnectionState.Open)
                await db.Database.ExecuteSqlInterpolatedAsync($"select pg_advisory_unlock({LockKey(id)})");
        }
        finally { await db.Database.CloseConnectionAsync(); }
    }
}
