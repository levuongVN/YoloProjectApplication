using System.Security.Cryptography;
using TomatoCare.Api.Contracts;

namespace TomatoCare.Api.Services.Onnx;

internal static class Yolo26Model
{
    internal const string FileName = "YOLO26-M_FP32.onnx";
    internal const string Sha256 = "500087cc57688606f85bb43ef0a58c0421d6f5211b4fc0c2007c19a18ae75248";
    internal const int FileSize = 81_680_450;
    internal const int Side = 640;
    internal const int CandidateCount = 8_400;
    internal const int Channels = 13;
    internal const int MaxDetections = 300;
    internal const float Confidence = 0.50f;
    internal const float NmsIou = 0.50f;
    internal const string InputName = "images";
    internal const string OutputName = "output0";
    internal static readonly long[] InputShape = [1, 3, Side, Side];
    internal static readonly int[] OutputShape = [1, Channels, CandidateCount];
    internal static readonly ModelMetadata Identity = new("YOLO26-M", "fp32-500087cc5768", "detection");

    internal static readonly ModelClass[] Classes =
    [
        new("Early Blight", "early_blight", "Bệnh đốm vòng", "fungal"),
        new("Healthy", "healthy", "Lá khỏe", "healthy"),
        new("Late Blight", "late_blight", "Bệnh mốc sương", "oomycete"),
        new("Leaf Miner", "leaf_miner", "Sâu vẽ bùa", "pest"),
        new("Leaf Mold", "leaf_mold", "Bệnh mốc lá", "fungal"),
        new("Mosaic Virus", "mosaic_virus", "Bệnh khảm lá", "viral"),
        new("Septoria", "septoria_leaf_spot", "Bệnh đốm lá Septoria", "fungal"),
        new("Spider Mites", "spider_mites", "Nhện đỏ", "pest"),
        new("Yellow Leaf Curl Virus", "tomato_yellow_leaf_curl_virus", "Bệnh xoăn vàng lá", "viral"),
    ];

    internal static bool MatchesHash(ReadOnlySpan<byte> bytes, string expected) =>
        Convert.ToHexStringLower(SHA256.HashData(bytes)) == expected;

    internal static string ClassMetadata => "{" + string.Join(", ", Classes.Select((item, id) => $"{id}: '{item.Original}'")) + "}";
}

internal sealed record ModelClass(string Original, string Key, string Label, string Category);
