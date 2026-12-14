using System.ComponentModel.DataAnnotations;
using System.Linq.Expressions;
using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using TomatoCare.Api.Contracts;
using TomatoCare.Api.Data;
using TomatoCare.Api.Infrastructure;
using TomatoCare.Api.Services;

namespace TomatoCare.Api.Controllers;

[ApiController, Route("api/predictions")]
public sealed class PredictionsController(
    TomatoCareDb db, ImageValidator imageValidator, IPredictionService predictionService,
    IWebHostEnvironment environment, DiseaseCatalog catalog, PredictionReceipts receipts,
    PredictionStorage storage, SavedPredictions saved) : ControllerBase
{
    private static readonly Expression<Func<Prediction, HistoryItem>> History = row =>
        new HistoryItem(row.Id, row.DiseaseId, row.ModelId, row.PredictedClass, row.Confidence, row.InferenceTimeMs,
            row.Status, row.CreatedAt, row.ImagePath != null, row.Mode, row.Disease == null ? null : row.Disease.DisplayNameVi,
            row.Model.Version, row.IsLowConfidence, row.Model.TaskType, row.Disease == null ? null : row.Disease.Category,
            row.Title, row.PersonalNote);

    [HttpPost, AllowAnonymous, EnableRateLimiting("prediction")]
    [Consumes("multipart/form-data")]
    [ProducesResponseType<PredictionResponse>(200)]
    [ProducesResponseType<ValidationProblemDetails>(400)]
    [ProducesResponseType<ProblemDetails>(413)]
    [ProducesResponseType<ProblemDetails>(429)]
    [ProducesResponseType<ProblemDetails>(503)]
    [ProducesResponseType<ProblemDetails>(504)]
    public async Task<ActionResult<PredictionResponse>> Predict(
        [FromForm] PredictionUpload upload, CancellationToken cancellation)
    {
        if (upload.SaveResult)
        {
            if (User.Identity?.IsAuthenticated != true) return Challenge();
            if (storage.Available)
                return Problem(statusCode: 400, title: "Hãy xem kết quả và dùng POST /api/predictions/save để xác nhận lưu.");
            return Problem(statusCode: 501, title: "Lưu ảnh sẽ khả dụng khi Storage được kết nối.");
        }
        if (!storage.Available && !environment.IsDevelopment() && !environment.IsEnvironment("Testing"))
            return Problem(statusCode: 503, title: "Dịch vụ nhận diện chưa được cấu hình.");

        var image = upload.Image!;
        var (failure, mediaType) = await imageValidator.CheckAsync(image, cancellation);
        if (failure == 400)
        {
            ModelState.AddModelError("image", "Ảnh cần là JPEG, PNG hoặc WebP hợp lệ, một khung hình, tối đa 20 megapixel.");
            return ValidationProblem(ModelState);
        }
        if (failure == 413) return Problem(statusCode: 413, title: "Ảnh vượt quá 5 MB.");
        if (failure == 429) return Problem(statusCode: 429, title: "Bộ xử lý ảnh đang bận. Vui lòng thử lại.");

        using var stream = image.OpenReadStream();
        PredictionResponse result;
        try { result = await predictionService.PredictAsync(stream, cancellation); }
        catch (PredictionFailure error)
        {
            return Problem(statusCode: error.Status, title: error.Message,
                extensions: new Dictionary<string, object?> { ["code"] = error.Code });
        }
        var disease = result.Prediction is null ? null : await catalog.GetPublishedAsync(result.Prediction.ClassName, cancellation);
        result = result with { Disease = disease?.Info };
        if (!storage.Available || upload.Intent is not Guid intent || intent == Guid.Empty)
            return Ok(result);
        var user = User.Identity?.IsAuthenticated == true ? User.UserId() : (Guid?)null;
        var hash = await PredictionReceipts.ImageHashAsync(image, cancellation);
        Response.Headers.CacheControl = "no-store";
        return Ok(result with { Receipt = receipts.Issue(user, intent, hash, mediaType!, disease?.Id, result) });
    }

    [HttpPost("save"), Authorize, EnableRateLimiting("prediction")]
    [Consumes("multipart/form-data")]
    public async Task<IActionResult> Save([FromForm] SavePredictionUpload upload, CancellationToken cancellation)
    {
        if (!storage.Available) return Problem(statusCode: 503, title: "Chưa cấu hình lưu ảnh.");
        var user = User.UserId();
        var receipt = receipts.Read(upload.Receipt, user, upload.Intent, out var expired);
        if (receipt is null) return expired
            ? SaveProblem(400, "receipt_expired", "Phiếu lưu đã hết hạn. Hãy nhận diện lại ảnh để có kết quả mới.")
            : SaveProblem(400, "receipt_invalid", "Phiếu lưu không hợp lệ. Hãy nhận diện lại ảnh.");
        if (upload.Image!.Length > ImageValidator.MaxImageBytes)
            return Problem(statusCode: 413, title: "Ảnh vượt quá 5 MB.");
        if (await PredictionReceipts.ImageHashAsync(upload.Image, cancellation) != receipt.ImageHash)
            return Problem(statusCode: 400, title: "Ảnh không khớp với kết quả nhận diện ban đầu.");
        try
        {
            var result = await saved.SaveAsync(receipt, user, upload.Image);
            if (result == 200) return Ok(new { id = receipt.Id });
            return result switch
            {
                423 => SaveProblem(423, "save_in_progress", "Yêu cầu lưu đang được xử lý. Hãy đợi rồi thử lại."),
                409 => SaveProblem(409, "receipt_unavailable", "Phiếu lưu không còn khả dụng. Hãy nhận diện lại ảnh."),
                _ => SaveProblem(503, "save_unavailable", "Dịch vụ lưu ảnh tạm thời gián đoạn. Hãy thử lại."),
            };
        }
        catch (Exception error) when (IsStorageFailure(error))
        {
            return SaveProblem(503, "save_unavailable", "Chưa xác nhận được việc lưu ảnh. Hãy thử lưu lại.");
        }
    }

    [HttpGet, Authorize]
    public async Task<ActionResult<PageResult<HistoryItem>>> List(
        [FromQuery] HistoryQuery filter, CancellationToken cancellation)
    {
        if (filter.From > filter.To)
        {
            ModelState.AddModelError("from", "Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.");
            return ValidationProblem(ModelState);
        }
        var rows = await FilterHistoryAsync(filter, cancellation);
        var total = await rows.CountAsync(cancellation);
        var items = await rows.OrderByDescending(row => row.CreatedAt).ThenBy(row => row.Id)
            .Skip((filter.Page - 1) * filter.PageSize).Take(filter.PageSize)
            .Select(History)
            .ToListAsync(cancellation);
        return Ok(new PageResult<HistoryItem>(items, filter.Page, filter.PageSize, total));
    }

    [HttpGet("export"), Authorize]
    public async Task<IActionResult> Export([FromQuery] HistoryQuery filter, CancellationToken cancellation)
    {
        if (filter.From > filter.To)
        {
            ModelState.AddModelError("from", "Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.");
            return ValidationProblem(ModelState);
        }

        var rows = await FilterHistoryAsync(filter, cancellation);
        var results = await rows.OrderByDescending(row => row.CreatedAt).ThenBy(row => row.Id)
            .Take(HistoryCsv.MaxRows + 1)
            .Select(row => new HistoryCsvRow(row.Id, row.Title, row.CreatedAt,
                row.Disease == null ? row.PredictedClass : row.Disease.DisplayNameVi, row.Confidence,
                TomatoCareDb.CountRegions(row.Detections), row.Model.Version, row.InferenceTimeMs, row.PersonalNote,
                db.Feedbacks.Any(reply => reply.PredictionId == row.Id && reply.UserId == row.UserId)))
            .ToListAsync(cancellation);
        Response.Headers.CacheControl = "no-store";
        Response.Headers["X-History-Export-Truncated"] = results.Count > HistoryCsv.MaxRows ? "true" : "false";
        return File(HistoryCsv.Encode(results.Take(HistoryCsv.MaxRows)), "text/csv; charset=utf-8", "tomatocare-lich-su.csv");
    }

    [HttpPut("{id:guid}/metadata"), Authorize]
    public async Task<ActionResult<HistoryMetadata>> UpdateMetadata(Guid id, HistoryMetadata input, CancellationToken cancellation)
    {
        var user = User.UserId();
        var title = Normalize(input.Title);
        var note = Normalize(input.PersonalNote);
        var rows = db.Predictions.Where(row => row.Id == id && row.UserId == user && row.Status == "completed");
        if (db.Database.IsRelational())
        {
            if (await rows.ExecuteUpdateAsync(update => update.SetProperty(row => row.Title, title)
                    .SetProperty(row => row.PersonalNote, note), cancellation) == 0)
                return NotFound();
        }
        else
        {
            var row = await rows.SingleOrDefaultAsync(cancellation);
            if (row is null) return NotFound();
            row.Title = title;
            row.PersonalNote = note;
            await db.SaveChangesAsync(cancellation);
        }
        return Ok(new HistoryMetadata(title, note));
    }

    private static string? Normalize(string? value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    private async Task<IQueryable<Prediction>> FilterHistoryAsync(HistoryQuery filter, CancellationToken cancellation)
    {
        var userId = User.UserId();
        var rows = db.Predictions.AsNoTracking().Where(row => row.UserId == userId && row.Status != "pending");
        if (!string.IsNullOrWhiteSpace(filter.Query))
        {
            var term = filter.Query.Trim().ToLowerInvariant();
            rows = rows.Where(row => row.PredictedClass != null && row.PredictedClass.ToLower().Contains(term) ||
                row.Disease != null && row.Disease.DisplayNameVi.ToLower().Contains(term) ||
                row.Title != null && row.Title.ToLower().Contains(term));
        }
        if (filter.Mode is not null) rows = rows.Where(row => row.Mode == filter.Mode);
        if (filter.DiseaseId is Guid disease)
        {
            var className = await db.Diseases.Where(row => row.Id == disease && row.IsPublished)
                .Select(row => row.ClassName).SingleOrDefaultAsync(cancellation);
            if (className is null)
                rows = rows.Where(row => row.DiseaseId == disease);
            else if (db.Database.IsRelational())
            {
                // SavedPredictions serializes detections using the CLR property names.
                var match = JsonSerializer.Serialize(new[] { new { ClassName = className } });
                rows = rows.Where(row => row.DiseaseId == disease || EF.Functions.JsonContains(row.Detections, match));
            }
            else
                rows = rows.Where(row => row.DiseaseId == disease || HasDetection(row.Detections, className));
        }
        if (filter.From is DateTimeOffset from) rows = rows.Where(row => row.CreatedAt >= from.ToUniversalTime());
        if (filter.To is DateTimeOffset to) rows = rows.Where(row => row.CreatedAt <= to.ToUniversalTime());
        return rows;
    }

    [HttpGet("{id:guid}"), Authorize]
    public async Task<ActionResult<HistoryItem>> Detail(Guid id, CancellationToken cancellation)
    {
        var userId = User.UserId();
        var isAdmin = await db.Profiles.AnyAsync(row => row.Id == userId && row.Role == "admin", cancellation);
        var rows = db.Predictions.AsNoTracking().Where(item => item.Id == id && item.Status != "pending");
        var row = await rows.Where(item => item.UserId == userId).Select(History).SingleOrDefaultAsync(cancellation);
        if (row is not null) return Ok(row);
        if (!isAdmin) return NotFound();
        var technical = await rows.Select(History).SingleOrDefaultAsync(cancellation);
        return technical is null ? NotFound() : Ok(technical with { Title = null, PersonalNote = null });
    }

    [HttpGet("{id:guid}/report"), Authorize]
    public async Task<ActionResult<SavedPredictionDetail>> Report(Guid id, CancellationToken cancellation)
    {
        var user = User.UserId();
        var rows = db.Predictions.AsNoTracking().Where(row => row.Id == id && row.UserId == user && row.Status == "completed");
        var row = await rows.Include(item => item.Model).Include(item => item.Disease).SingleOrDefaultAsync(cancellation);
        if (row is null) return NotFound();
        var disease = row.DiseaseId is Guid key ? await catalog.GetPublishedAsync(key.ToString(), cancellation) : null;
        var prediction = row.PredictedClass is { } name && row.Confidence is decimal confidence
            ? new PredictionCandidate(name, (double)confidence, row.IsLowConfidence) : null;
        var result = new PredictionResponse(row.Id, row.Mode, new(row.Model.ModelName, row.Model.Version, row.Model.TaskType),
            prediction, JsonSerializer.Deserialize<TopPrediction[]>(row.TopPredictions) ?? [], row.InferenceTimeMs,
            disease?.Info, JsonSerializer.Deserialize<Detection[]>(row.Detections) ?? [],
            ImageWidth: row.ImageWidth, ImageHeight: row.ImageHeight);
        var feedback = await db.Feedbacks.AsNoTracking().Where(item => item.PredictionId == id && item.UserId == user)
            .Select(item => new FeedbackResponseData(item.IsCorrect, item.SuggestedClass, item.Comment)).SingleOrDefaultAsync(cancellation);
        var item = new HistoryItem(row.Id, row.DiseaseId, row.ModelId, row.PredictedClass, row.Confidence, row.InferenceTimeMs,
            row.Status, row.CreatedAt, row.ImagePath != null, row.Mode, row.Disease?.DisplayNameVi, row.Model.Version,
            row.IsLowConfidence, row.Model.TaskType, row.Disease?.Category, row.Title, row.PersonalNote);
        return Ok(new SavedPredictionDetail(item, result, feedback));
    }

    [HttpGet("{id:guid}/image"), Authorize]
    public async Task<IActionResult> Image(Guid id, CancellationToken cancellation)
    {
        var user = User.UserId();
        var path = await db.Predictions.AsNoTracking()
            .Where(row => row.Id == id && row.UserId == user && row.Status == "completed").Select(row => row.ImagePath)
            .SingleOrDefaultAsync(cancellation);
        if (path is null) return NotFound();
        if (!storage.Available) return Problem(statusCode: 503, title: "Chưa cấu hình lưu trữ ảnh.");
        Response.Headers.CacheControl = "no-store";
        try { return Ok(new { url = await storage.SignAsync(path, cancellation), expiresIn = PredictionStorage.SignedUrlSeconds }); }
        catch (Exception error) when (IsStorageFailure(error))
        {
            return Problem(statusCode: 503, title: "Chưa thể mở ảnh đã lưu.");
        }
    }

    [HttpDelete("{id:guid}"), Authorize]
    public async Task<IActionResult> Delete(Guid id)
    {
        try
        {
            return await saved.DeleteAsync(id, User.UserId()) switch
            {
                204 => NoContent(),
                404 => NotFound(),
                409 => Problem(statusCode: 409, title: "Kết quả đang được xử lý. Hãy thử lại."),
                _ => Problem(statusCode: 503, title: "Chưa thể xóa kết quả."),
            };
        }
        catch (Exception error) when (IsStorageFailure(error))
        {
            return Problem(statusCode: 503, title: "Chưa xác nhận được việc xóa ảnh. Hãy thử xóa lại.");
        }
    }

    private static bool IsStorageFailure(Exception error) =>
        error is StorageUnavailableException or HttpRequestException or OperationCanceledException;

    private static bool HasDetection(string detections, string className) =>
        JsonSerializer.Deserialize<Detection[]>(detections)?.Any(item => item.ClassName == className) == true;

    private ObjectResult SaveProblem(int status, string code, string title) =>
        Problem(statusCode: status, title: title, extensions: new Dictionary<string, object?> { ["code"] = code });
}

public sealed class HistoryQuery : PageQuery
{
    [StringLength(120)] public string? Query { get; init; }
    [RegularExpression("^(mock|model)$")] public string? Mode { get; init; }
    public Guid? DiseaseId { get; init; }
    public DateTimeOffset? From { get; init; }
    public DateTimeOffset? To { get; init; }
}
