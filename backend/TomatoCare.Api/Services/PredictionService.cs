using TomatoCare.Api.Contracts;

namespace TomatoCare.Api.Services;

internal sealed class PredictionFailure(int status, string code, string title) : Exception(title)
{
    public int Status { get; } = status;
    public string Code { get; } = code;
}

public interface IPredictionService
{
    Task<PredictionResponse> PredictAsync(Stream image, CancellationToken cancellation);
}

public sealed class MockPredictionService : IPredictionService
{
    public Task<PredictionResponse> PredictAsync(Stream image, CancellationToken cancellation)
    {
        cancellation.ThrowIfCancellationRequested();
        return Task.FromResult(new PredictionResponse(
            null, "mock", new ModelMetadata("Mock Tomato Leaf", "mock-0.3", "classification"),
            new PredictionCandidate("early_blight", 0.87, false),
            [
                new("early_blight", 0.87, "Bệnh đốm vòng"),
                new("septoria_leaf_spot", 0.08, "Đốm lá Septoria"),
                new("healthy", 0.05, "Lá khỏe"),
            ],
            0, null, []));
    }
}
