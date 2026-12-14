using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace TomatoCare.Api.Contracts;

public sealed class PredictionUpload
{
    [Required]
    public IFormFile? Image { get; init; }
    public bool SaveResult { get; init; }
    public Guid? Intent { get; init; }
}

public sealed class SavePredictionUpload
{
    [Required] public IFormFile? Image { get; init; }
    public Guid Intent { get; init; }
    public const int MaxReceiptCharacters = 128 * 1024;
    [Required, StringLength(MaxReceiptCharacters)] public string Receipt { get; init; } = "";
}

public sealed record ModelMetadata(string Name, string Version, string TaskType);
public sealed record PredictionCandidate(string ClassName, double Confidence, bool IsLowConfidence);
public sealed record TopPrediction(string ClassName, double Confidence,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? DisplayName);
public sealed record Detection(string ClassName, double Confidence, double[] Box,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] int? ClassId = null,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? DisplayNameVi = null,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? Category = null);
public sealed record PredictionHealth(string Status, string PredictionMode, bool ModelLoaded, bool ModelReady,
    ModelMetadata? Model, string? FailureCode);
public sealed record PredictionResponse(
    Guid? Id, string Mode, ModelMetadata Model, PredictionCandidate? Prediction,
    IReadOnlyList<TopPrediction> TopPredictions, double InferenceTimeMs,
    DiseaseInfo? Disease, IReadOnlyList<Detection> Detections,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? Receipt = null,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] int? ImageWidth = null,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] int? ImageHeight = null);

public sealed record HistoryItem(
    Guid Id, Guid? DiseaseId, Guid ModelId, string? PredictedClass, decimal? Confidence,
    int InferenceTimeMs, string Status, DateTimeOffset CreatedAt, bool HasStoredImage,
    string Mode, string? DiseaseName, string ModelVersion, bool IsLowConfidence,
    string? TaskType = null, string? DiseaseCategory = null, string? Title = null, string? PersonalNote = null);

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public sealed record HistoryMetadata([StringLength(120)] string? Title, [StringLength(1000)] string? PersonalNote);

public sealed record SavedPredictionDetail(HistoryItem Item, PredictionResponse Result, FeedbackResponseData? Feedback);
public sealed record FeedbackResponseData(bool IsCorrect, string? SuggestedClass, string? Comment);
