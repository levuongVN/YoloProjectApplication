using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using TomatoCare.Api.Contracts;
using TomatoCare.Api.Data;
using TomatoCare.Api.Infrastructure;
using TomatoCare.Api.Services;

namespace TomatoCare.Api.Controllers;

[ApiController, Authorize]
public sealed class FeedbackController(TomatoCareDb db, TimeProvider clock) : ControllerBase
{
    [HttpPost("api/feedbacks")]
    public async Task<ActionResult<FeedbackResponse>> Create(FeedbackInput input, CancellationToken cancellation)
    {
        if (input.PredictionId == Guid.Empty)
        {
            ModelState.AddModelError("predictionId", "Cần mã kết quả hợp lệ.");
            return ValidationProblem(ModelState);
        }
        var userId = User.UserId();
        if (!await CanReviewAsync(input.PredictionId, userId, cancellation))
            return NotFound();
        if (await db.Feedbacks.AnyAsync(row => row.PredictionId == input.PredictionId, cancellation))
            return Problem(statusCode: 409, title: "Kết quả này đã có phản hồi.");
        var proposed = input.SuggestedClass is null ? null : DiseaseCatalog.NormalizeClass(input.SuggestedClass);
        if (!await IsPublishedAsync(proposed, cancellation)) return SuggestionUnavailable();
        var row = new Feedback
        {
            Id = Guid.NewGuid(),
            PredictionId = input.PredictionId,
            UserId = userId,
            IsCorrect = input.IsCorrect!.Value,
            SuggestedClass = proposed,
            Comment = input.Comment?.Trim(),
            CreatedAt = clock.GetUtcNow(),
        };
        db.Feedbacks.Add(row);
        try
        {
            await db.SaveChangesAsync(cancellation);
        }
        catch (DbUpdateException exception) when (exception.InnerException is PostgresException
        { SqlState: PostgresErrorCodes.UniqueViolation })
        {
            return Problem(statusCode: 409, title: "Kết quả này đã có phản hồi.");
        }
        return StatusCode(201, new FeedbackResponse(row.Id, row.PredictionId, row.UserId,
            row.IsCorrect, row.SuggestedClass, row.Comment, row.CreatedAt));
    }

    [HttpPut("api/feedbacks/{predictionId:guid}")]
    public async Task<IActionResult> Update(Guid predictionId, FeedbackUpdate input, CancellationToken cancellation)
    {
        var userId = User.UserId();
        if (!await CanReviewAsync(predictionId, userId, cancellation)) return NotFound();
        var row = await db.Feedbacks.SingleOrDefaultAsync(item =>
            item.PredictionId == predictionId && item.UserId == userId, cancellation);
        if (row is null) return NotFound();
        var proposed = input.SuggestedClass is null ? null : DiseaseCatalog.NormalizeClass(input.SuggestedClass);
        if (!await IsPublishedAsync(proposed, cancellation)) return SuggestionUnavailable();
        row.IsCorrect = input.IsCorrect!.Value;
        row.SuggestedClass = proposed;
        row.Comment = input.Comment?.Trim();
        await db.SaveChangesAsync(cancellation);
        return Ok(new FeedbackResponse(row.Id, row.PredictionId, row.UserId, row.IsCorrect, row.SuggestedClass, row.Comment, row.CreatedAt));
    }

    private Task<bool> CanReviewAsync(Guid predictionId, Guid userId, CancellationToken cancellation) =>
        db.Predictions.AnyAsync(row => row.Id == predictionId && row.UserId == userId && row.Status == "completed", cancellation);

    private async Task<bool> IsPublishedAsync(string? proposed, CancellationToken cancellation) =>
        proposed is null || await db.Diseases.AnyAsync(item => item.ClassName == proposed && item.IsPublished, cancellation);

    private ObjectResult SuggestionUnavailable() =>
        Problem(statusCode: 400, title: "Mục đề xuất đã ngừng công khai. Hãy chọn mục khác hoặc chọn Không xác định được bệnh.",
            extensions: new Dictionary<string, object?> { ["code"] = "suggestion_unavailable" });

    [HttpGet("api/admin/feedbacks"), Authorize(Policy = "Admin")]
    public async Task<PageResult<FeedbackResponse>> List(
        [FromQuery] PageQuery page, [FromQuery] bool? isCorrect, CancellationToken cancellation)
    {
        var rows = db.Feedbacks.AsNoTracking();
        if (isCorrect is bool value) rows = rows.Where(row => row.IsCorrect == value);
        var total = await rows.CountAsync(cancellation);
        var results = await rows.OrderByDescending(row => row.CreatedAt).ThenBy(row => row.Id)
            .Skip((page.Page - 1) * page.PageSize).Take(page.PageSize)
            .Select(row => new FeedbackResponse(row.Id, row.PredictionId, row.UserId,
                row.IsCorrect, row.SuggestedClass, row.Comment, row.CreatedAt)).ToListAsync(cancellation);
        return new PageResult<FeedbackResponse>(results, page.Page, page.PageSize, total);
    }
}

public sealed record FeedbackInput(Guid PredictionId, [Required] bool? IsCorrect,
    [StringLength(100), RegularExpression("^[a-zA-Z0-9_-]+$")] string? SuggestedClass,
    [StringLength(1000)] string? Comment);

public sealed record FeedbackUpdate([Required] bool? IsCorrect,
    [StringLength(100), RegularExpression("^[a-zA-Z0-9_-]+$")] string? SuggestedClass,
    [StringLength(1000)] string? Comment);

public sealed record FeedbackResponse(Guid Id, Guid PredictionId, Guid UserId, bool IsCorrect,
    string? SuggestedClass, string? Comment, DateTimeOffset CreatedAt);
