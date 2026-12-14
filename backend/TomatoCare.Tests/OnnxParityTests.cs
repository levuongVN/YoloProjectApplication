using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Text.Json;
using Microsoft.AspNetCore.Builder;
using Microsoft.Extensions.Logging.Abstractions;
using TomatoCare.Api.Contracts;
using TomatoCare.Api.Services;
using TomatoCare.Api.Services.Onnx;
using Xunit;

namespace TomatoCare.Tests;

public sealed class OnnxParityTests
{
    [OnnxFixtures]
    public async Task MeasureTheOfficialModelOnTheReferenceInputs()
    {
        var data = Environment.GetEnvironmentVariable("TOMATOCARE_ONNX_IMAGES")!;
        var output = Environment.GetEnvironmentVariable("TOMATOCARE_ONNX_OUTPUT")!;
        var model = Environment.GetEnvironmentVariable("TOMATOCARE_ONNX_MODEL")!;
        var builder = WebApplication.CreateBuilder();
        builder.Configuration["Prediction:ModelPath"] = model;
        using var predictor = new OnnxPredictionService(builder.Configuration, builder.Environment,
            NullLogger<OnnxPredictionService>.Instance);
        Assert.True(predictor.Health.ModelReady, predictor.Health.FailureCode);

        var inputs = Directory.EnumerateFiles(data).Where(path =>
            Path.GetExtension(path).ToLowerInvariant() is ".jpg" or ".jpeg" or ".png" or ".webp")
            .Order(StringComparer.Ordinal).ToArray();
        Assert.NotEmpty(inputs);
        foreach (var file in inputs.Take(3))
        {
            await using var image = File.OpenRead(file);
            await predictor.PredictAsync(image, default);
        }

        var samples = new List<object>();
        foreach (var file in inputs)
        {
            var bytes = await File.ReadAllBytesAsync(file);
            using var image = new MemoryStream(bytes, writable: false);
            var start = Stopwatch.GetTimestamp();
            var result = await predictor.PredictAsync(image, default);
            var elapsed = Stopwatch.GetElapsedTime(start).TotalMilliseconds;
            Assert.Equal("model", result.Mode);
            samples.Add(new
            {
                image = Path.GetFileName(file),
                sha256 = Convert.ToHexStringLower(SHA256.HashData(bytes)),
                result.ImageWidth, result.ImageHeight, result.InferenceTimeMs,
                totalTimeMs = elapsed,
                result.Detections,
            });
        }

        using var inputStarted = new ManualResetEventSlim();
        using var releaseInput = new ManualResetEventSlim();
        using var first = new PausedImage(await File.ReadAllBytesAsync(inputs[0]), inputStarted, releaseInput);
        using var second = File.OpenRead(inputs[0]);
        using var cancellation = new CancellationTokenSource();
        var inFlight = predictor.PredictAsync(first, cancellation.Token);
        try
        {
            Assert.True(inputStarted.Wait(TimeSpan.FromSeconds(5)), "Prediction did not reach the image decoder.");
            var saturation = await Assert.ThrowsAsync<PredictionFailure>(() => predictor.PredictAsync(second, default));
            Assert.Equal("model_busy", saturation.Code);
            await cancellation.CancelAsync();
        }
        finally
        {
            releaseInput.Set();
        }
        await Assert.ThrowsAnyAsync<OperationCanceledException>(() => inFlight);
        using var afterCancellation = File.OpenRead(inputs[0]);
        Assert.Equal("model", (await predictor.PredictAsync(afterCancellation, default)).Mode);

        using var process = Process.GetCurrentProcess();
        await File.WriteAllTextAsync(output, JsonSerializer.Serialize(new
        {
            runtime = Microsoft.ML.OnnxRuntime.OrtEnv.Instance().GetVersionString(),
            model = Yolo26Model.Identity,
            artifactSha256 = Yolo26Model.Sha256,
            coordinates = "normalized xyxy in the EXIF-oriented original image",
            config = new { provider = "CPU", imageSize = Yolo26Model.Side, batch = 1,
                confidence = Yolo26Model.Confidence, nmsIou = Yolo26Model.NmsIou,
                classAware = true, maxDetections = Yolo26Model.MaxDetections },
            os = RuntimeInformation.OSDescription,
            arch = RuntimeInformation.ProcessArchitecture.ToString(),
            warmup = Math.Min(inputs.Length, 3),
            peakWorkingSetBytes = process.PeakWorkingSet64,
            samples,
        }, new JsonSerializerOptions(JsonSerializerDefaults.Web) { WriteIndented = true }));
    }

    private sealed class PausedImage(byte[] bytes, ManualResetEventSlim started, ManualResetEventSlim release)
        : MemoryStream(bytes, writable: false)
    {
        public override int Read(byte[] buffer, int offset, int count)
        {
            started.Set();
            if (!release.Wait(TimeSpan.FromSeconds(10)))
                throw new TimeoutException("Image read was not released by the test.");
            return base.Read(buffer, offset, count);
        }
    }
}

internal sealed class OnnxFixturesAttribute : FactAttribute
{
    public OnnxFixturesAttribute()
    {
        if (new[] { "TOMATOCARE_ONNX_IMAGES", "TOMATOCARE_ONNX_OUTPUT", "TOMATOCARE_ONNX_MODEL" }
            .Any(name => string.IsNullOrWhiteSpace(Environment.GetEnvironmentVariable(name))))
            Skip = "Provide the official ONNX artifact and Validation fixtures to run this CPU integration test.";
    }
}
