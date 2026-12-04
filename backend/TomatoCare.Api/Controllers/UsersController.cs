using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TomatoCare.Api.Contracts;
using TomatoCare.Api.Data;
using TomatoCare.Api.Infrastructure;

namespace TomatoCare.Api.Controllers;

[ApiController, Route("api/users/me"), Authorize]
public sealed class UsersController(TomatoCareDb db, TimeProvider clock) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<ProfileResponse>> Get(CancellationToken cancellation)
    {
        var row = await db.Profiles.FindAsync([User.UserId()], cancellation);
        return row is null ? NotFound() : Ok(ProfileResponse.From(row));
    }

    [HttpPut]
    public async Task<ActionResult<ProfileResponse>> Update(ProfileInput input, CancellationToken cancellation)
    {
        var row = await db.Profiles.FindAsync([User.UserId()], cancellation);
        if (row is null) return NotFound();
        row.FullName = input.FullName?.Trim();
        row.AvatarUrl = input.AvatarUrl;
        row.UpdatedAt = clock.GetUtcNow();
        await db.SaveChangesAsync(cancellation);
        return Ok(ProfileResponse.From(row));
    }
}

[ApiController, Route("api/admin"), Authorize(Policy = "Admin")]
public sealed class AdminController(TomatoCareDb db, TimeProvider clock) : ControllerBase
{
    [HttpGet("users")]
    public async Task<PageResult<ProfileResponse>> Users([FromQuery] PageQuery page, CancellationToken cancellation)
    {
        var total = await db.Profiles.CountAsync(cancellation);
        var items = await db.Profiles.AsNoTracking().OrderByDescending(row => row.CreatedAt).ThenBy(row => row.Id)
            .Skip((page.Page - 1) * page.PageSize).Take(page.PageSize)
            .Select(row => new ProfileResponse(row.Id, row.FullName, row.AvatarUrl, row.Role, row.CreatedAt, row.UpdatedAt))
            .ToListAsync(cancellation);
        return new PageResult<ProfileResponse>(items, page.Page, page.PageSize, total);
    }

    [HttpGet("models")]
    public async Task<PageResult<AdminModelResponse>> Models([FromQuery] PageQuery page, CancellationToken cancellation)
    {
        var total = await db.AiModels.CountAsync(cancellation);
        var rows = await db.AiModels.AsNoTracking().OrderByDescending(row => row.CreatedAt).ThenBy(row => row.Id)
            .Skip((page.Page - 1) * page.PageSize).Take(page.PageSize).ToListAsync(cancellation);
        var items = rows.Select(row => new AdminModelResponse(row.Id, row.ModelName, row.Version, row.TaskType,
            System.Text.Json.JsonSerializer.Deserialize<System.Text.Json.JsonElement>(row.Metrics), row.IsActive, row.CreatedAt)).ToArray();
        return new PageResult<AdminModelResponse>(items, page.Page, page.PageSize, total);
    }

    [HttpGet("dashboard")]
    public async Task<DashboardResponse> Dashboard(
        CancellationToken cancellation, [FromQuery, RegularExpression("^(7d|30d|90d)$")] string period = "30d",
        [FromQuery, RegularExpression("^(mock|model)$")] string? mode = null)
    {
        var days = period switch { "7d" => 7, "90d" => 90, _ => 30 };
        var today = clock.GetUtcNow().UtcDateTime.Date;
        var start = new DateTimeOffset(today.AddDays(1 - days), TimeSpan.Zero);
        var end = new DateTimeOffset(today.AddDays(1), TimeSpan.Zero);
        var all = db.Predictions.AsNoTracking().Where(row => row.Status == "completed");
        var counts = await all.GroupBy(row => row.Mode)
            .Select(group => new PredictionModeCount(group.Key, group.Count())).ToListAsync(cancellation);
        if (mode is not null) all = all.Where(row => row.Mode == mode);
        var rows = all.Where(row => row.CreatedAt >= start && row.CreatedAt < end);
        var total = await all.CountAsync(cancellation);
        var byDay = await rows.GroupBy(row => DateOnly.FromDateTime(row.CreatedAt.UtcDateTime))
            .Select(group => new { Day = group.Key, Count = group.Count() }).ToDictionaryAsync(item => item.Day, item => item.Count, cancellation);
        var byClass = await rows.Where(row => row.PredictedClass != null).GroupBy(row => row.PredictedClass!)
            .Select(group => new { ClassName = group.Key, Count = group.Count() })
            .OrderByDescending(item => item.Count).ThenBy(item => item.ClassName).ToListAsync(cancellation);
        var timeline = Enumerable.Range(0, days).Select(index =>
        {
            var date = DateOnly.FromDateTime(start.UtcDateTime.AddDays(index));
            return new PredictionDay(date, byDay.GetValueOrDefault(date));
        }).ToArray();
        return new DashboardResponse(period, total, timeline,
            byClass.Select(item => new PredictionCount(item.ClassName, item.Count)).ToArray(), counts, mode);
    }
}

public sealed record ProfileInput([StringLength(150)] string? FullName,
    [StringLength(2048), HttpUrl] string? AvatarUrl);

public sealed record ProfileResponse(Guid Id, string? FullName, string? AvatarUrl, string Role,
    DateTimeOffset CreatedAt, DateTimeOffset UpdatedAt)
{
    public static ProfileResponse From(Profile row) =>
        new(row.Id, row.FullName, row.AvatarUrl, row.Role, row.CreatedAt, row.UpdatedAt);
}

public sealed record AdminModelResponse(Guid Id, string Name, string Version, string TaskType,
    System.Text.Json.JsonElement Metrics, bool IsActive, DateTimeOffset CreatedAt);
public sealed record PredictionCount(string ClassName, int Count);
public sealed record PredictionDay(DateOnly Date, int Count);
public sealed record PredictionModeCount(string Mode, int Count);
public sealed record DashboardResponse(string Period, int TotalPredictions,
    IReadOnlyList<PredictionDay> ByDay, IReadOnlyList<PredictionCount> ByClass,
    IReadOnlyList<PredictionModeCount> ByMode, string? Mode);
