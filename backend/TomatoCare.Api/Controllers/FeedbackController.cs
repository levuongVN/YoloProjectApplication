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
    public async Task<ActionResult<PageResult<AdminFeedbackResponse>>> List(
        [FromQuery] AdminFeedbackQuery options, CancellationToken cancellation)
    {
        if (options.From > options.To)
        {
            ModelState.AddModelError("from", "Ngày bắt đầu phải trước ngày kết thúc.");
            return ValidationProblem(ModelState);
        }

        var rows = from feedback in db.Feedbacks.AsNoTracking()
            join prediction in db.Predictions.AsNoTracking() on feedback.PredictionId equals prediction.Id
            select new { Feedback = feedback, Prediction = prediction };
        if (options.IsCorrect is bool value) rows = rows.Where(row => row.Feedback.IsCorrect == value);
        if (options.Mode is not null) rows = rows.Where(row => row.Prediction.Mode == options.Mode);
        if (options.From is { } from) rows = rows.Where(row => row.Feedback.CreatedAt >= from.ToUniversalTime());
        if (options.To is { } to) rows = rows.Where(row => row.Feedback.CreatedAt < to.ToUniversalTime());
        if (!string.IsNullOrWhiteSpace(options.Query))
        {
            var term = options.Query.Trim().ToLowerInvariant();
            var matchingClasses = db.Diseases.Where(item => item.DisplayNameVi.ToLower().Contains(term) ||
                item.DisplayNameEn.ToLower().Contains(term)).Select(item => item.ClassName);
            rows = rows.Where(row => (row.Feedback.Comment != null && row.Feedback.Comment.ToLower().Contains(term)) ||
                (row.Feedback.SuggestedClass != null && (row.Feedback.SuggestedClass.Contains(term) || matchingClasses.Contains(row.Feedback.SuggestedClass))) ||
                (row.Prediction.PredictedClass != null && (row.Prediction.PredictedClass.Contains(term) || matchingClasses.Contains(row.Prediction.PredictedClass))));
        }
        var total = await rows.CountAsync(cancellation);
        var results = await rows.OrderByDescending(row => row.Feedback.CreatedAt).ThenBy(row => row.Feedback.Id)
            .Skip((options.Page - 1) * options.PageSize).Take(options.PageSize)
            .Select(row => new AdminFeedbackResponse(row.Feedback.Id, row.Feedback.PredictionId, row.Feedback.UserId,
                row.Feedback.IsCorrect, row.Feedback.SuggestedClass, row.Feedback.Comment, row.Feedback.CreatedAt,
                row.Prediction.PredictedClass, row.Prediction.Model.Version, row.Prediction.Mode,
                db.Diseases.Where(item => item.ClassName == row.Prediction.PredictedClass).Select(item => item.DisplayNameVi).FirstOrDefault(),
                db.Diseases.Where(item => item.ClassName == row.Feedback.SuggestedClass).Select(item => item.DisplayNameVi).FirstOrDefault()))
            .ToListAsync(cancellation);
        return new PageResult<AdminFeedbackResponse>(results, options.Page, options.PageSize, total);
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


public sealed class AdminFeedbackQuery : PageQuery
{
    public bool? IsCorrect { get; init; }
    [RegularExpression("^(mock|model)$")] public string? Mode { get; init; }
    [StringLength(120)] public string? Query { get; init; }
    public DateTimeOffset? From { get; init; }
    public DateTimeOffset? To { get; init; }
}

public sealed record AdminFeedbackResponse(Guid Id, Guid PredictionId, Guid UserId, bool IsCorrect,
    string? SuggestedClass, string? Comment, DateTimeOffset CreatedAt, string? PredictedClass, string ModelVersion, string Mode,
    string? PredictedLabel, string? SuggestedLabel);
