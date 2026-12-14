using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TomatoCare.Api.Contracts;
using TomatoCare.Api.Data;
using TomatoCare.Api.Infrastructure;
using TomatoCare.Api.Services;
using TomatoCare.Api.Services.Onnx;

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
        if (input.AvatarUrl is not null && input.AvatarUrl != row.AvatarUrl)
            return Problem(statusCode: 400, title: "Ảnh đại diện phải lấy từ kho ảnh riêng của tài khoản.");
        row.FullName = input.FullName?.Trim();
        row.UpdatedAt = clock.GetUtcNow();
        await db.SaveChangesAsync(cancellation);
        return Ok(ProfileResponse.From(row));
    }
}

[ApiController, Route("api/admin"), Authorize(Policy = "Admin")]
public sealed class AdminController(TomatoCareDb db, TimeProvider clock, IPredictionService prediction, SupabaseHealth supabaseHealth) : ControllerBase
{
    [HttpGet("users")]
    public async Task<PageResult<ProfileResponse>> Users([FromQuery] AdminUserQuery options, CancellationToken cancellation)
    {
        var users = db.Profiles.AsNoTracking();
        if (options.Role is not null) users = users.Where(row => row.Role == options.Role);
        if (!string.IsNullOrWhiteSpace(options.Query))
        {
            var term = options.Query.Trim().ToLowerInvariant();
            users = Guid.TryParse(term, out var id)
                ? users.Where(row => row.Id == id)
                : users.Where(row => row.FullName != null && row.FullName.ToLower().Contains(term));
        }
        var total = await users.CountAsync(cancellation);
        var items = await users.OrderByDescending(row => row.CreatedAt).ThenBy(row => row.Id)
            .Skip((options.Page - 1) * options.PageSize).Take(options.PageSize)
            .Select(row => new ProfileResponse(row.Id, row.FullName, row.AvatarUrl, row.Role, row.CreatedAt, row.UpdatedAt))
            .ToListAsync(cancellation);
        return new PageResult<ProfileResponse>(items, options.Page, options.PageSize, total);
    }

    [HttpGet("models")]
    public async Task<PageResult<AdminModelResponse>> Models([FromQuery] PageQuery options, CancellationToken cancellation)
    {
        var total = await db.AiModels.CountAsync(cancellation);
        var rows = await db.AiModels.AsNoTracking().OrderByDescending(row => row.CreatedAt).ThenBy(row => row.Id)
            .Skip((options.Page - 1) * options.PageSize).Take(options.PageSize).ToListAsync(cancellation);
        var items = rows.Select(AdminModelResponse.From).ToArray();
        return new PageResult<AdminModelResponse>(items, options.Page, options.PageSize, total);
    }

    [HttpGet("models/official")]
    public async Task<ActionResult<AdminModelResponse>> OfficialModel(CancellationToken cancellation)
    {
        var identity = Yolo26Model.Identity;
        var row = await db.AiModels.AsNoTracking().Where(item => item.ModelName == identity.Name && item.Version == identity.Version)
            .OrderByDescending(item => item.CreatedAt).ThenBy(item => item.Id).FirstOrDefaultAsync(cancellation);
        return row is null ? NoContent() : Ok(AdminModelResponse.From(row));
    }

    [HttpGet("system")]
    public async Task<object> SystemStatus(CancellationToken cancellation, [FromQuery] bool probe = true)
    {
        var health = prediction is OnnxPredictionService onnx ? onnx.Health
            : new PredictionHealth("ok", "mock", false, false, null, null);
        var databaseTask = probe && db.Database.IsRelational()
            ? ServiceCheck.MeasureAsync(clock, "database", db.Database.CanConnectAsync, cancellation)
            : Task.FromResult(ServiceCheck.NotChecked);
        var authTask = probe ? supabaseHealth.AuthAsync(cancellation) : Task.FromResult(ServiceCheck.NotChecked);
        var storageTask = probe ? supabaseHealth.StorageAsync(cancellation) : Task.FromResult(ServiceCheck.NotChecked);
        await Task.WhenAll(databaseTask, authTask, storageTask);
        var (database, auth, storage) = (await databaseTask, await authTask, await storageTask);
        return new
        {
            api = "available", prediction = health, database = database.Status, auth = auth.Status, storage = storage.Status,
            checks = new { database, auth, storage }, checkedAt = clock.GetUtcNow(),
            official = new
            {
                model = Yolo26Model.Identity, precision = "FP32", runtime = "ONNX Runtime 1.24.4 CPU",
                inputSize = Yolo26Model.Side, artifactBytes = Yolo26Model.FileSize, sha256 = Yolo26Model.Sha256,
                confidence = Yolo26Model.Confidence, nmsIou = Yolo26Model.NmsIou,
                classes = Yolo26Model.Classes.Select((item, i) => new { id = i, item.Key, item.Original, item.Label }),
                parity = new { images = 39, matched = 160, expected = 160, meanIou = .999934481, minIou = .997258838, maxConfidenceDelta = .002243277 },
                benchmark = new { machine = "Apple M1 · macOS 26.5.1 arm64 · CPU", date = "2026-12-05", nativeMedianMs = 290.55, nativeP95Ms = 344.30, pipelineMedianMs = 305.78 }
            }
        };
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
        var totalUsers = await db.Profiles.CountAsync(cancellation);
        var totalFeedback = await db.Feedbacks.CountAsync(cancellation);
        var totalDiseases = await db.Diseases.CountAsync(cancellation);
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
        var feedback = await (from reply in db.Feedbacks.AsNoTracking()
            join image in all on reply.PredictionId equals image.Id
            where reply.CreatedAt >= start && reply.CreatedAt < end
            group reply by reply.IsCorrect into groupRows
            select new FeedbackCount(groupRows.Key, groupRows.Count())).ToListAsync(cancellation);
        var detections = await DetectionCounts(start, end, mode, rows, cancellation);
        var timeline = Enumerable.Range(0, days).Select(index =>
        {
            var date = DateOnly.FromDateTime(start.UtcDateTime.AddDays(index));
            return new PredictionDay(date, byDay.GetValueOrDefault(date));
        }).ToArray();
        return new DashboardResponse(period, total, timeline,
            byClass.Select(item => new PredictionCount(item.ClassName, item.Count)).ToArray(), counts, mode,
            totalUsers, totalFeedback, totalDiseases, counts.Sum(item => item.Count), timeline.Sum(item => item.Count),
            detections.Sum(item => item.Boxes), detections, feedback);
    }

    private async Task<List<DetectionCount>> DetectionCounts(DateTimeOffset start, DateTimeOffset end, string? mode,
        IQueryable<Prediction> rows, CancellationToken cancellation)
    {
        if (db.Database.IsRelational())
            return await db.Database.SqlQuery<DetectionCount>($"""
                select region.value ->> 'ClassName' as "ClassName",
                       count(distinct image.id)::int as "Images", count(*)::int as "Boxes"
                  from public.predictions as image
                  cross join lateral jsonb_array_elements(image.detections) as region(value)
                 where image.status = 'completed' and image.created_at >= {start} and image.created_at < {end}
                   and ({mode}::text is null or image.mode = {mode}::text)
                   and region.value ->> 'ClassName' is not null
                 group by region.value ->> 'ClassName'
                 order by "Images" desc, "ClassName"
                """).ToListAsync(cancellation);

        var saved = await rows.Select(item => new { item.Id, item.Detections }).ToListAsync(cancellation);
        return saved.SelectMany(item => (System.Text.Json.JsonSerializer.Deserialize<Detection[]>(item.Detections) ?? [])
                .Select(region => new { item.Id, region.ClassName }))
            .GroupBy(item => item.ClassName).Select(group => new DetectionCount(group.Key, group.Select(item => item.Id).Distinct().Count(), group.Count()))
            .OrderByDescending(item => item.Images).ThenBy(item => item.ClassName).ToList();
    }
}

public sealed class AdminUserQuery : PageQuery
{
    [StringLength(120)] public string? Query { get; init; }
    [RegularExpression("^(admin|user)$")] public string? Role { get; init; }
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
    System.Text.Json.JsonElement Metrics, bool IsActive, DateTimeOffset CreatedAt)
{
    public static AdminModelResponse From(AiModel row) =>
        new(row.Id, row.ModelName, row.Version, row.TaskType,
            System.Text.Json.JsonSerializer.Deserialize<System.Text.Json.JsonElement>(row.Metrics), row.IsActive, row.CreatedAt);
}
public sealed record PredictionCount(string ClassName, int Count);
public sealed record PredictionDay(DateOnly Date, int Count);
public sealed record PredictionModeCount(string Mode, int Count);
public sealed record DetectionCount(string ClassName, int Images, int Boxes);
public sealed record FeedbackCount(bool IsCorrect, int Count);
public sealed record DashboardResponse(string Period, int TotalPredictions,
    IReadOnlyList<PredictionDay> ByDay, IReadOnlyList<PredictionCount> ByClass,
    IReadOnlyList<PredictionModeCount> ByMode, string? Mode,
    int TotalUsers, int TotalFeedback, int TotalDiseases, int AllSavedImages, int PeriodSavedImages, int PeriodBoxes,
    IReadOnlyList<DetectionCount> ByDetectionClass, IReadOnlyList<FeedbackCount> FeedbackByCorrectness);
