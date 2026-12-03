using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace TomatoCare.Api.Contracts;

public sealed class PredictionUpload
{
    [Required]
    public IFormFile? Image { get; init; }
    public bool SaveResult { get; init; }
}

public sealed record ModelMetadata(string Name, string Version, string TaskType);
public sealed record PredictionCandidate(string ClassName, double Confidence, bool IsLowConfidence);
public sealed record TopPrediction(string ClassName, double Confidence,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? DisplayName);
public sealed record Detection(string ClassName, double Confidence, double[] Box);
public sealed record PredictionResponse(
    Guid? Id, string Mode, ModelMetadata Model, PredictionCandidate? Prediction,
    IReadOnlyList<TopPrediction> TopPredictions, double InferenceTimeMs,
    DiseaseInfo? Disease, IReadOnlyList<Detection> Detections);

public sealed record HistoryItem(
    Guid Id, Guid? DiseaseId, Guid ModelId, string? PredictedClass, decimal? Confidence,
    int InferenceTimeMs, string Status, DateTimeOffset CreatedAt, bool HasStoredImage);
