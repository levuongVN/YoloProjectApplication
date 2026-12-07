using System.Diagnostics;
using System.Security.Cryptography;
using System.Text.Json;
using Microsoft.AspNetCore.Builder;
using Microsoft.Extensions.Logging;
using TomatoCare.Api.Services.Onnx;
using Xunit;

namespace TomatoCare.Tests;

public sealed class OnnxCloseoutBenchmark
{
    [BenchmarkFixture]
    public async Task MeasureSequentialInferenceWithoutHttpRateLimit()
    {
        var imagePath = Environment.GetEnvironmentVariable("TOMATOCARE_BENCH_IMAGE")!;
        var bytes = await File.ReadAllBytesAsync(imagePath);
        var builder = WebApplication.CreateBuilder();
        builder.Configuration["Prediction:ModelPath"] = Environment.GetEnvironmentVariable("TOMATOCARE_ONNX_MODEL");
        using var process = Process.GetCurrentProcess();
        long Rss()
        {
            process.Refresh();
            return process.WorkingSet64;
        }

        var logger = new StageLogger();
        var rssBefore = Rss();
        using var predictor = new OnnxPredictionService(builder.Configuration, builder.Environment, logger);
        Assert.True(predictor.Health.ModelReady, predictor.Health.FailureCode);

        async Task Predict()
        {
            using var input = new MemoryStream(bytes, writable: false);
            Assert.Equal("model", (await predictor.PredictAsync(input, default)).Mode);
        }

        for (var index = 0; index < 3; index++) await Predict();
        var rssWarm = Rss();
        var peakRss = rssWarm;
        logger.Samples.Clear();
        var cpuBefore = process.TotalProcessorTime;
        var start = Stopwatch.GetTimestamp();
        for (var index = 0; index < 30; index++)
        {
            var inference = Predict();
            while (!inference.IsCompleted)
            {
                peakRss = Math.Max(peakRss, Rss());
                await Task.WhenAny(inference, Task.Delay(50));
            }
            await inference;
        }
        var cpu = (process.TotalProcessorTime - cpuBefore).TotalMilliseconds;
        Assert.Equal(30, logger.Samples.Count);
        await File.WriteAllTextAsync(Environment.GetEnvironmentVariable("TOMATOCARE_BENCH_OUTPUT")!,
            JsonSerializer.Serialize(new
            {
                image = Path.GetFileName(imagePath),
                imageSha256 = Convert.ToHexStringLower(SHA256.HashData(bytes)),
                artifactSha256 = Yolo26Model.Sha256,
                runtime = Microsoft.ML.OnnxRuntime.OrtEnv.Instance().GetVersionString(),
                framework = System.Runtime.InteropServices.RuntimeInformation.FrameworkDescription,
                concurrency = 1,
                explicitWarmups = 3,
                rssBeforeBytes = rssBefore,
                rssAfterWarmupBytes = rssWarm,
                peakObservedRssBytes = peakRss,
                rssAfterBytes = Rss(),
                cpuMs = cpu,
                wallMs = Stopwatch.GetElapsedTime(start).TotalMilliseconds,
                samples = logger.Samples,
            }, new JsonSerializerOptions(JsonSerializerDefaults.Web) { WriteIndented = true }));
    }

    private sealed class StageLogger : ILogger<OnnxPredictionService>
    {
        public List<Dictionary<string, double>> Samples { get; } = [];
        public IDisposable? BeginScope<TState>(TState state) where TState : notnull => null;
        public bool IsEnabled(LogLevel logLevel) => true;

        public void Log<TState>(LogLevel logLevel, EventId eventId, TState state, Exception? exception,
            Func<TState, Exception?, string> formatter)
        {
            if (state is not IEnumerable<KeyValuePair<string, object?>> fields) return;
            var timings = fields.Where(field => field.Key is "Preprocess" or "Inference" or "Postprocess" or "Total")
                .ToDictionary(field => field.Key, field => (double)field.Value!);
            if (timings.Count == 4) Samples.Add(timings);
        }
    }
}

internal sealed class BenchmarkFixtureAttribute : FactAttribute
{
    public BenchmarkFixtureAttribute()
    {
        if (new[] { "TOMATOCARE_BENCH_IMAGE", "TOMATOCARE_BENCH_OUTPUT", "TOMATOCARE_ONNX_MODEL" }
            .Any(name => string.IsNullOrWhiteSpace(Environment.GetEnvironmentVariable(name))))
            Skip = "Local benchmark requires the official artifact, one Validation image, and an output path.";
    }
}
