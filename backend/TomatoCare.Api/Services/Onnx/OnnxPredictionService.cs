using System.Diagnostics;
using Microsoft.ML.OnnxRuntime;
using TomatoCare.Api.Contracts;
using OrtSessionOptions = Microsoft.ML.OnnxRuntime.SessionOptions;

namespace TomatoCare.Api.Services.Onnx;

internal sealed class OnnxPredictionService : IPredictionService, IDisposable
{
    private readonly ILogger<OnnxPredictionService> _logger;
    private readonly InferenceSession? _session;
    private readonly SemaphoreSlim _slots;
    private readonly TimeSpan _timeout;
    private readonly string? _failure;
    private static readonly string[] Outputs = [Yolo26Model.OutputName];

    public OnnxPredictionService(IConfiguration config, IWebHostEnvironment environment, ILogger<OnnxPredictionService> logger)
    {
        _logger = logger;
        var concurrency = config.GetValue("Prediction:MaxConcurrentInference", 1);
        var seconds = config.GetValue("Prediction:TimeoutSeconds", 15);
        var intraOpThreads = config.GetValue<int>("Prediction:IntraOpNumThreads");
        if (concurrency is < 1 or > 4 || seconds is < 1 or > 120)
            throw new InvalidOperationException("Prediction concurrency must be 1–4 and timeout must be 1–120 seconds.");
        if (intraOpThreads < 0 || intraOpThreads > Environment.ProcessorCount)
            throw new InvalidOperationException("Prediction:IntraOpNumThreads must be 0 (auto) or within the .NET process CPU count.");
        if (config.GetValue("Prediction:ConfidenceThreshold", Yolo26Model.Confidence) != Yolo26Model.Confidence ||
            config.GetValue("Prediction:NmsIouThreshold", Yolo26Model.NmsIou) != Yolo26Model.NmsIou)
            throw new InvalidOperationException("The registered artifact requires confidence and NMS IoU thresholds of 0.50.");
        _slots = new(concurrency, concurrency);
        _timeout = TimeSpan.FromSeconds(seconds);

        var configured = config["Prediction:ModelPath"] ?? Path.Combine("..", "models", Yolo26Model.FileName);
        var path = Path.GetFullPath(configured, environment.ContentRootPath);
        try
        {
            using var file = File.OpenRead(path);
            if (file.Length != Yolo26Model.FileSize) throw new ModelLoadException("model_checksum_invalid");
            var model = new byte[Yolo26Model.FileSize];
            file.ReadExactly(model);
            if (!Yolo26Model.MatchesHash(model, Yolo26Model.Sha256)) throw new ModelLoadException("model_checksum_invalid");

            using var options = new OrtSessionOptions { GraphOptimizationLevel = GraphOptimizationLevel.ORT_ENABLE_ALL };
            if (intraOpThreads > 0) options.IntraOpNumThreads = intraOpThreads;
            var session = new InferenceSession(model, options);
            try
            {
                Validate(session);
                using var warmup = new RunOptions();
                using var deadline = new CancellationTokenSource(TimeSpan.FromSeconds(60));
                using var termination = deadline.Token.Register(() => Terminate(warmup));
                Run(session, new float[3 * Yolo26Model.Side * Yolo26Model.Side], warmup, deadline.Token,
                    static (_, _, _) => Array.Empty<Detection>(), default);
                _session = session;
                _logger.LogInformation("Loaded {Model} {Version} with ONNX Runtime {Runtime}, input images [1,3,640,640], output output0 [1,13,8400]",
                    Yolo26Model.Identity.Name, Yolo26Model.Identity.Version, OrtEnv.Instance().GetVersionString());
            }
            catch
            {
                session.Dispose();
                throw;
            }
        }
        catch (Exception error) when (error is IOException or UnauthorizedAccessException or ModelLoadException
            or OnnxRuntimeException or TypeInitializationException or DllNotFoundException or BadImageFormatException
            or EntryPointNotFoundException or OperationCanceledException)
        {
            _failure = error switch
            {
                ModelLoadException failure => failure.Message,
                FileNotFoundException or DirectoryNotFoundException => "model_missing",
                IOException or UnauthorizedAccessException => "model_unreadable",
                _ => "model_runtime_unavailable",
            };
            _logger.LogError("ONNX model unavailable: {Failure} ({ErrorKind}).", _failure, error.GetType().Name);
        }
    }

    internal PredictionHealth Health => new("ok", "onnx", _session is not null, _session is not null, Yolo26Model.Identity, _failure);

    public async Task<PredictionResponse> PredictAsync(Stream image, CancellationToken cancellation)
    {
        if (_session is not { } session)
            throw new PredictionFailure(503, _failure ?? "model_runtime_unavailable", "Model nhận diện chưa sẵn sàng.");
        if (!await _slots.WaitAsync(0, cancellation))
            throw new PredictionFailure(429, "model_busy", "Model đang xử lý ảnh khác. Hãy thử lại.");

        using var deadline = CancellationTokenSource.CreateLinkedTokenSource(cancellation);
        deadline.CancelAfter(_timeout);
        try
        {
            // Keep the slot until the native call returns, including termination after deadline/disconnect.
            return await Task.Run(() => Predict(session, image, deadline.Token), CancellationToken.None);
        }
        catch (Exception error) when (error is OperationCanceledException or OnnxRuntimeException)
        {
            cancellation.ThrowIfCancellationRequested();
            if (deadline.IsCancellationRequested)
                throw new PredictionFailure(504, "model_timeout", "Model xử lý quá thời gian cho phép. Hãy thử lại.");
            _logger.LogError("ONNX inference failed ({ErrorKind}).", error.GetType().Name);
            throw new PredictionFailure(503, "model_inference_failed", "Model tạm thời không xử lý được ảnh.");
        }
        catch (InvalidDataException)
        {
            throw new PredictionFailure(400, "invalid_image", "Không thể giải mã ảnh để nhận diện.");
        }
        finally { _slots.Release(); }
    }

    private PredictionResponse Predict(InferenceSession session, Stream image, CancellationToken cancellation)
    {
        var started = Stopwatch.GetTimestamp();
        cancellation.ThrowIfCancellationRequested();
        var (tensor, transform) = Letterbox.Prepare(image, cancellation);
        var preprocessMs = Stopwatch.GetElapsedTime(started).TotalMilliseconds;
        using var options = new RunOptions();
        using var termination = cancellation.Register(() => Terminate(options));
        var inferenceStart = Stopwatch.GetTimestamp();
        var detections = Run(session, tensor, options, cancellation, Yolo26Output.Decode, transform, out var nativeMs);
        var (primary, classes) = Yolo26Output.Summarize(detections);
        var postprocessMs = Stopwatch.GetElapsedTime(inferenceStart).TotalMilliseconds - nativeMs;
        _logger.LogInformation("YOLO26 CPU preprocess={Preprocess:F2}ms inference={Inference:F2}ms postprocess={Postprocess:F2}ms total={Total:F2}ms",
            preprocessMs, nativeMs, postprocessMs, Stopwatch.GetElapsedTime(started).TotalMilliseconds);
        return new(null, "model", Yolo26Model.Identity, primary, classes, Math.Round(nativeMs, 2),
            null, detections, ImageWidth: transform.Width, ImageHeight: transform.Height);
    }

    private delegate Detection[] ParseOutput(ReadOnlySpan<float> values, Letterbox transform, CancellationToken cancellation);

    private static Detection[] Run(InferenceSession session, float[] tensor, RunOptions options,
        CancellationToken cancellation, ParseOutput parse, Letterbox transform) =>
        Run(session, tensor, options, cancellation, parse, transform, out _);

    private static Detection[] Run(InferenceSession session, float[] tensor, RunOptions options,
        CancellationToken cancellation, ParseOutput parse, Letterbox transform, out double elapsed)
    {
        cancellation.ThrowIfCancellationRequested();
        using var input = OrtValue.CreateTensorValueFromMemory(tensor, Yolo26Model.InputShape);
        var inputs = new Dictionary<string, OrtValue> { [Yolo26Model.InputName] = input };
        var start = Stopwatch.GetTimestamp();
        using var output = session.Run(options, inputs, Outputs);
        elapsed = Stopwatch.GetElapsedTime(start).TotalMilliseconds;
        cancellation.ThrowIfCancellationRequested();
        return parse(output[0].GetTensorDataAsSpan<float>(), transform, cancellation);
    }

    private static void Terminate(RunOptions options)
    {
        try { options.Terminate = true; }
        catch (OnnxRuntimeException) { /* The active call still owns the slot until it exits. */ }
    }

    private static void Validate(InferenceSession session)
    {
        if (!TensorMatches(session.InputMetadata, Yolo26Model.InputName, [1, 3, 640, 640]) ||
            !TensorMatches(session.OutputMetadata, Yolo26Model.OutputName, Yolo26Model.OutputShape))
            throw new ModelLoadException("model_tensor_mismatch");

        var metadata = session.ModelMetadata.CustomMetadataMap;
        if (metadata.GetValueOrDefault("task") is string task && task != "detect" ||
            metadata.GetValueOrDefault("names") is string names && names != Yolo26Model.ClassMetadata)
            throw new ModelLoadException("model_metadata_mismatch");
    }

    private static bool TensorMatches(IReadOnlyDictionary<string, NodeMetadata> map, string name, int[] shape) =>
        map.Count == 1 && map.TryGetValue(name, out var tensor) &&
        tensor.ElementType == typeof(float) && tensor.Dimensions.SequenceEqual(shape);

    public void Dispose()
    {
        _session?.Dispose();
        _slots.Dispose();
    }

    private sealed class ModelLoadException(string code) : Exception(code);
}
