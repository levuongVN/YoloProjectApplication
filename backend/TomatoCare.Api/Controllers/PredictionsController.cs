using System.ComponentModel.DataAnnotations;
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
    IWebHostEnvironment environment) : ControllerBase
{
    [HttpPost, AllowAnonymous, EnableRateLimiting("prediction")]
    [Consumes("multipart/form-data")]
    [ProducesResponseType<PredictionResponse>(200)]
    [ProducesResponseType<ValidationProblemDetails>(400)]
    [ProducesResponseType<ProblemDetails>(413)]
    [ProducesResponseType<ProblemDetails>(429)]
    public async Task<ActionResult<PredictionResponse>> Predict(
        [FromForm] PredictionUpload upload, CancellationToken cancellation)
    {
        if (upload.SaveResult)
        {
            if (User.Identity?.IsAuthenticated != true) return Challenge();
            return Problem(statusCode: 501, title: "Lưu ảnh sẽ khả dụng khi Storage được kết nối.");
        }
        if (!environment.IsDevelopment() && !environment.IsEnvironment("Testing"))
            return Problem(statusCode: 503, title: "Dịch vụ nhận diện chưa được cấu hình.");

        var image = upload.Image!;
        var failure = await imageValidator.CheckAsync(image, cancellation);
        if (failure == 400)
        {
            ModelState.AddModelError("image", "Ảnh cần là JPEG, PNG hoặc WebP hợp lệ, một khung hình, tối đa 20 megapixel.");
            return ValidationProblem(ModelState);
        }
        if (failure == 413) return Problem(statusCode: 413, title: "Ảnh vượt quá 5 MB.");
        if (failure == 429) return Problem(statusCode: 429, title: "Bộ xử lý ảnh đang bận. Vui lòng thử lại.");

        using var stream = image.OpenReadStream();
        return Ok(await predictionService.PredictAsync(stream, cancellation));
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
        var userId = User.UserId();
        var rows = db.Predictions.AsNoTracking().Where(row => row.UserId == userId);
        if (!string.IsNullOrWhiteSpace(filter.Query))
        {
            var term = filter.Query.Trim().ToLowerInvariant();
            rows = rows.Where(row => row.PredictedClass != null && row.PredictedClass.ToLower().Contains(term));
        }
        if (filter.DiseaseId is Guid disease) rows = rows.Where(row => row.DiseaseId == disease);
        if (filter.From is DateTimeOffset from) rows = rows.Where(row => row.CreatedAt >= from.ToUniversalTime());
        if (filter.To is DateTimeOffset to) rows = rows.Where(row => row.CreatedAt <= to.ToUniversalTime());
        var total = await rows.CountAsync(cancellation);
        var items = await rows.OrderByDescending(row => row.CreatedAt).ThenBy(row => row.Id)
            .Skip((filter.Page - 1) * filter.PageSize).Take(filter.PageSize)
            .Select(row => new HistoryItem(row.Id, row.DiseaseId, row.ModelId, row.PredictedClass, row.Confidence,
                row.InferenceTimeMs, row.Status, row.CreatedAt, row.ImagePath != null))
            .ToListAsync(cancellation);
        return Ok(new PageResult<HistoryItem>(items, filter.Page, filter.PageSize, total));
    }

    [HttpGet("{id:guid}"), Authorize]
    public async Task<ActionResult<HistoryItem>> Detail(Guid id, CancellationToken cancellation)
    {
        var row = await FindAccessibleAsync(id, cancellation);
        if (row is null) return NotFound();
        return Ok(new HistoryItem(row.Id, row.DiseaseId, row.ModelId, row.PredictedClass, row.Confidence,
            row.InferenceTimeMs, row.Status, row.CreatedAt, row.ImagePath != null));
    }

    [HttpDelete("{id:guid}"), Authorize]
    public async Task<IActionResult> Delete(Guid id, CancellationToken cancellation)
    {
        var row = await FindAccessibleAsync(id, cancellation);
        if (row is null) return NotFound();
        if (row.ImagePath is not null) return Problem(statusCode: 501, title: "Cần kết nối Storage trước khi xóa ảnh đã lưu.");
        var feedback = await db.Feedbacks.SingleOrDefaultAsync(item => item.PredictionId == id, cancellation);
        if (feedback is not null) db.Feedbacks.Remove(feedback);
        db.Predictions.Remove(row);
        await db.SaveChangesAsync(cancellation);
        return NoContent();
    }

    private async Task<Prediction?> FindAccessibleAsync(Guid id, CancellationToken cancellation)
    {
        var userId = User.UserId();
        var isAdmin = await db.Profiles.AnyAsync(row => row.Id == userId && row.Role == "admin", cancellation);
        return await db.Predictions.SingleOrDefaultAsync(row => row.Id == id && (row.UserId == userId || isAdmin), cancellation);
    }
}

public sealed class HistoryQuery : PageQuery
{
    [StringLength(120)] public string? Query { get; init; }
    public Guid? DiseaseId { get; init; }
    public DateTimeOffset? From { get; init; }
    public DateTimeOffset? To { get; init; }
}
