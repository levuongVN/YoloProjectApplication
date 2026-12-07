using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using TomatoCare.Api.Contracts;
using TomatoCare.Api.Data;
using TomatoCare.Api.Services.Onnx;

namespace TomatoCare.Api.Services;

public sealed class DiseaseCatalog(TomatoCareDb db, TimeProvider clock)
{
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);

    private static readonly string[] SupportedClasses = Yolo26Model.Classes.Select(item => item.Key).ToArray();

    public async Task<PageResult<DiseaseDetails>> ListAsync(
        PageQuery page, string? query, bool? published, CancellationToken cancellation, string? category = null, bool? supported = null)
    {
        IQueryable<Disease> rows = db.Diseases.AsNoTracking();
        if (published is bool visibility) rows = rows.Where(row => row.IsPublished == visibility);
        if (category is not null) rows = rows.Where(row => row.Category == category);
        if (supported is bool modelSupported) rows = rows.Where(row => SupportedClasses.Contains(row.ClassName) == modelSupported);
        if (!string.IsNullOrWhiteSpace(query))
        {
            var term = query.Trim().ToLowerInvariant();
            rows = rows.Where(row => row.DisplayNameVi.ToLower().Contains(term) ||
                row.DisplayNameEn.ToLower().Contains(term) || row.ClassName.Contains(term));
        }
        var total = await rows.CountAsync(cancellation);
        var items = await rows.OrderBy(row => row.DisplayNameVi).ThenBy(row => row.Id)
            .Skip((page.Page - 1) * page.PageSize).Take(page.PageSize).ToListAsync(cancellation);
        return new PageResult<DiseaseDetails>(items.Select(ToDetails).ToArray(), page.Page, page.PageSize, total);
    }

    public async Task<DiseaseDetails?> GetPublishedAsync(string key, CancellationToken cancellation)
    {
        var rows = db.Diseases.AsNoTracking().Where(row => row.IsPublished);
        var row = Guid.TryParse(key, out var id)
            ? await rows.FirstOrDefaultAsync(item => item.Id == id || item.ClassName == key, cancellation)
            : await rows.SingleOrDefaultAsync(item => item.ClassName == NormalizeClass(key), cancellation);
        return row is null ? null : ToDetails(row);
    }

    public async Task<(DiseaseDetails? Disease, string? Conflict)> SaveAsync(
        Guid? id, DiseaseInput input, CancellationToken cancellation)
    {
        var row = id is Guid key ? await db.Diseases.FindAsync([key], cancellation) : new Disease();
        if (row is null) return (null, null);
        var className = NormalizeClass(input.ClassName);
        if ((className == "healthy") != (input.Category == "healthy"))
            return (null, "healthy_category_locked");
        if (id is not null && row.ClassName != className &&
            (SupportedClasses.Contains(row.ClassName) || SupportedClasses.Contains(className)))
            return (null, "class_locked");
        if (await db.Diseases.AnyAsync(item => item.ClassName == className && item.Id != row.Id, cancellation))
            return (null, "class_conflict");

        row.ClassName = className;
        row.DisplayNameVi = input.DisplayNameVi.Trim();
        row.DisplayNameEn = input.DisplayNameEn.Trim();
        row.Category = input.Category;
        row.Description = input.Description.Trim();
        row.ImageUrl = input.ImageUrl;
        row.Symptoms = input.Symptoms;
        row.Causes = input.Causes;
        row.Conditions = input.Conditions;
        row.Treatment = input.Treatment;
        row.Prevention = input.Prevention;
        row.ReferenceSources = JsonSerializer.Serialize(input.ReferenceSources, Json);
        row.IsPublished = input.IsPublished;
        row.UpdatedAt = clock.GetUtcNow();
        if (id is null)
        {
            row.Id = Guid.NewGuid();
            row.CreatedAt = row.UpdatedAt;
            db.Diseases.Add(row);
        }
        try
        {
            await db.SaveChangesAsync(cancellation);
        }
        catch (DbUpdateException exception) when (exception.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation })
        {
            return (null, "class_conflict");
        }
        return (ToDetails(row), null);
    }

    public async Task<bool> UnpublishAsync(Guid id, CancellationToken cancellation)
    {
        var row = await db.Diseases.FindAsync([id], cancellation);
        if (row is null) return false;
        row.IsPublished = false;
        row.UpdatedAt = clock.GetUtcNow();
        await db.SaveChangesAsync(cancellation);
        return true;
    }

    public static string NormalizeClass(string key) =>
        key.StartsWith("Tomato___", StringComparison.OrdinalIgnoreCase) ? key[9..].ToLowerInvariant() : key.ToLowerInvariant();

    private static DiseaseDetails ToDetails(Disease row) => new(row.Id, row.ClassName, row.Category, row.ImageUrl, row.IsPublished,
        new DiseaseInfo(row.DisplayNameVi, row.DisplayNameEn, row.Description, row.Symptoms, row.Causes,
            row.Treatment, row.Prevention, JsonSerializer.Deserialize<ReferenceSource[]>(row.ReferenceSources, Json) ?? []), row.Conditions, row.UpdatedAt, SupportedClasses.Contains(row.ClassName));
}
