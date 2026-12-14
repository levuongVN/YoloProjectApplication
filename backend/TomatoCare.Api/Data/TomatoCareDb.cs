using System.Text.Json;
using Microsoft.EntityFrameworkCore;

namespace TomatoCare.Api.Data;

public sealed class TomatoCareDb(DbContextOptions<TomatoCareDb> options) : DbContext(options)
{
    public DbSet<Profile> Profiles => Set<Profile>();
    public DbSet<Disease> Diseases => Set<Disease>();
    public DbSet<AiModel> AiModels => Set<AiModel>();
    public DbSet<Prediction> Predictions => Set<Prediction>();
    public DbSet<Feedback> Feedbacks => Set<Feedback>();
    public DbSet<ReceiptClaim> ReceiptClaims => Set<ReceiptClaim>();

    public static int CountRegions(string detections)
    {
        using var document = JsonDocument.Parse(detections);
        return document.RootElement.GetArrayLength();
    }

    protected override void OnModelCreating(ModelBuilder builder)
    {
        builder.Entity<Profile>().ToTable("profiles", "public");
        builder.Entity<Disease>().ToTable("diseases", "public");
        builder.Entity<AiModel>().ToTable("ai_models", "public");
        builder.Entity<Prediction>().ToTable("predictions", "public");
        builder.Entity<Feedback>().ToTable("feedbacks", "public");
        builder.Entity<ReceiptClaim>().ToTable("prediction_receipts", "tomatocare_private");

        builder.Entity<Disease>().HasIndex(row => row.ClassName).IsUnique();
        builder.Entity<Disease>().Property(row => row.ReferenceSources).HasColumnType("jsonb");
        builder.Entity<AiModel>().Property(row => row.Metrics).HasColumnType("jsonb");
        builder.Entity<AiModel>().HasIndex(row => new { row.ModelName, row.Version }).IsUnique();
        builder.Entity<AiModel>().HasIndex(row => row.IsActive).IsUnique().HasFilter("is_active");
        builder.Entity<Prediction>().Property(row => row.TopPredictions).HasColumnType("jsonb");
        builder.Entity<Prediction>().Property(row => row.Detections).HasColumnType("jsonb");
        builder.HasDbFunction(typeof(TomatoCareDb).GetMethod(nameof(CountRegions))!)
            .HasName("jsonb_array_length").IsBuiltIn();
        builder.Entity<Prediction>().HasIndex(row => new { row.UserId, row.CreatedAt }).IsDescending(false, true);
        builder.Entity<Prediction>().HasIndex(row => new { row.DiseaseId, row.CreatedAt });
        builder.Entity<Prediction>().HasIndex(row => row.CreatedAt);
        builder.Entity<Prediction>().HasOne<Profile>().WithMany().HasForeignKey(row => row.UserId).OnDelete(DeleteBehavior.Restrict);
        builder.Entity<Prediction>().HasOne(row => row.Disease).WithMany().HasForeignKey(row => row.DiseaseId).OnDelete(DeleteBehavior.SetNull);
        builder.Entity<Prediction>().HasOne(row => row.Model).WithMany().HasForeignKey(row => row.ModelId).OnDelete(DeleteBehavior.Restrict);
        builder.Entity<Feedback>().HasIndex(row => row.PredictionId).IsUnique();
        builder.Entity<Feedback>().HasIndex(row => new { row.UserId, row.CreatedAt });
        builder.Entity<Feedback>().HasOne<Prediction>().WithMany().HasForeignKey(row => row.PredictionId);
        builder.Entity<Feedback>().HasOne<Profile>().WithMany().HasForeignKey(row => row.UserId).OnDelete(DeleteBehavior.Restrict);

        foreach (var entity in builder.Model.GetEntityTypes())
            foreach (var property in entity.GetProperties())
                property.SetColumnName(JsonNamingPolicy.SnakeCaseLower.ConvertName(property.Name));
    }
}

public sealed class Profile
{
    public Guid Id { get; set; }
    public string? FullName { get; set; }
    public string? AvatarUrl { get; set; }
    public string Role { get; set; } = "user";
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset UpdatedAt { get; set; } = DateTimeOffset.UtcNow;
}

public sealed class Disease
{
    public Guid Id { get; set; }
    public string ClassName { get; set; } = "";
    public string DisplayNameVi { get; set; } = "";
    public string DisplayNameEn { get; set; } = "";
    public string Category { get; set; } = "other";
    public string Description { get; set; } = "";
    public string[] Symptoms { get; set; } = [];
    public string[] Causes { get; set; } = [];
    public string[] Conditions { get; set; } = [];
    public string[] Treatment { get; set; } = [];
    public string[] Prevention { get; set; } = [];
    public string? ImageUrl { get; set; }
    public string ReferenceSources { get; set; } = "[]";
    public bool IsPublished { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset UpdatedAt { get; set; } = DateTimeOffset.UtcNow;
}

public sealed class AiModel
{
    public Guid Id { get; set; }
    public string ModelName { get; set; } = "";
    public string Version { get; set; } = "";
    public string TaskType { get; set; } = "";
    public string Metrics { get; set; } = "{}";
    public bool IsActive { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}

public sealed class Prediction
{
    public Guid Id { get; set; }
    public string? Title { get; set; }
    public string? PersonalNote { get; set; }
    public Guid? UserId { get; set; }
    public Guid? DiseaseId { get; set; }
    public Disease? Disease { get; set; }
    public Guid ModelId { get; set; }
    public AiModel Model { get; set; } = null!;
    public string? ImagePath { get; set; }
    public string? PredictedClass { get; set; }
    public decimal? Confidence { get; set; }
    public string TopPredictions { get; set; } = "[]";
    public string Detections { get; set; } = "[]";
    public int? ImageWidth { get; set; }
    public int? ImageHeight { get; set; }
    public int InferenceTimeMs { get; set; }
    public string Mode { get; set; } = "mock";
    public bool IsLowConfidence { get; set; }
    public string Status { get; set; } = "completed";
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}

public sealed class Feedback
{
    public Guid Id { get; set; }
    public Guid PredictionId { get; set; }
    public Guid UserId { get; set; }
    public bool IsCorrect { get; set; }
    public string? SuggestedClass { get; set; }
    public string? Comment { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}

public sealed class ReceiptClaim
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public DateTimeOffset ExpiresAt { get; set; }
}
