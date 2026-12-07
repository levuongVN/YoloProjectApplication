using System.ComponentModel.DataAnnotations;

namespace TomatoCare.Api.Contracts;

public sealed class ReferenceSource
{
    [Required, StringLength(200)]
    public string Title { get; init; } = "";
    [Required, StringLength(2048), HttpUrl]
    public string Url { get; init; } = "";
}

public sealed record DiseaseInfo(
    string DisplayNameVi, string DisplayNameEn, string Description, string[] Symptoms,
    string[] Causes, string[] Treatment, string[] Prevention, ReferenceSource[] ReferenceSources);

public sealed record DiseaseDetails(Guid Id, string ClassName, string Category, string? ImageUrl, bool IsPublished,
    DiseaseInfo Info, string[] Conditions, DateTimeOffset UpdatedAt, bool ModelSupported);

public sealed class DiseaseInput : IValidatableObject
{
    [Required, StringLength(100), RegularExpression("^[a-zA-Z0-9_-]+$")]
    public string ClassName { get; init; } = "";
    [Required, StringLength(150)]
    public string DisplayNameVi { get; init; } = "";
    [Required, StringLength(150)]
    public string DisplayNameEn { get; init; } = "";
    [Required, RegularExpression("^(fungal|oomycete|bacterial|viral|healthy|pest|other)$")]
    public string Category { get; init; } = "other";
    [Required, StringLength(5000)]
    public string Description { get; init; } = "";
    [StringLength(2048), HttpUrl]
    public string? ImageUrl { get; init; }
    [Required, MaxLength(25)]
    public ReferenceSource[] ReferenceSources { get; init; } = [];
    [Required, MaxLength(25)]
    public string[] Symptoms { get; init; } = [];
    [Required, MaxLength(25)]
    public string[] Causes { get; init; } = [];
    [Required, MaxLength(25)]
    public string[] Conditions { get; init; } = [];
    [Required, MaxLength(25)]
    public string[] Treatment { get; init; } = [];
    [Required, MaxLength(25)]
    public string[] Prevention { get; init; } = [];
    public bool IsPublished { get; init; }

    public IEnumerable<ValidationResult> Validate(ValidationContext context)
    {
        if (IsPublished && ReferenceSources.Length == 0)
            yield return new ValidationResult("Thông tin công khai cần ít nhất một nguồn tham khảo.", [nameof(ReferenceSources)]);
        if (ReferenceSources.Any(source => source is null))
            yield return new ValidationResult("Nguồn tham khảo không được để trống.", [nameof(ReferenceSources)]);
        foreach (var field in new[] { (nameof(Symptoms), Symptoms), (nameof(Causes), Causes), (nameof(Conditions), Conditions), (nameof(Treatment), Treatment), (nameof(Prevention), Prevention) })
            if (field.Item2.Any(item => string.IsNullOrWhiteSpace(item) || item.Length > 1000))
                yield return new ValidationResult("Mỗi mục cần từ 1 đến 1000 ký tự.", [field.Item1]);
    }
}

public class PageQuery
{
    [Range(1, 10_000)]
    public int Page { get; init; } = 1;
    [Range(1, 100)]
    public int PageSize { get; init; } = 12;
}

public sealed record PageResult<T>(IReadOnlyList<T> Items, int Page, int PageSize, int Total);

public sealed class HttpUrlAttribute : ValidationAttribute
{
    public override bool IsValid(object? value) =>
        value is null || value is string url && Uri.TryCreate(url, UriKind.Absolute, out var uri) &&
        (uri.Scheme is "http" or "https") && string.IsNullOrEmpty(uri.UserInfo);
}
