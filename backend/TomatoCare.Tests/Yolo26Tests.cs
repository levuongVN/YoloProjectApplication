using Microsoft.AspNetCore.DataProtection;
using SkiaSharp;
using TomatoCare.Api.Contracts;
using TomatoCare.Api.Services;
using TomatoCare.Api.Services.Onnx;
using Xunit;
using Xunit.Abstractions;

namespace TomatoCare.Tests;

public sealed class Yolo26Tests(ITestOutputHelper output)
{
    [Fact]
    public void ManifestKeepsTheOfficialClassOrderAndTensorContract()
    {
        Assert.Equal(["early_blight", "healthy", "late_blight", "leaf_miner", "leaf_mold", "mosaic_virus",
            "septoria_leaf_spot", "spider_mites", "tomato_yellow_leaf_curl_virus"], Yolo26Model.Classes.Select(item => item.Key));
        Assert.Equal(new long[] { 1, 3, 640, 640 }, Yolo26Model.InputShape);
        Assert.Equal(new[] { 1, 13, 8400 }, Yolo26Model.OutputShape);
        Assert.True(Yolo26Model.MatchesHash("abc"u8, "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"));
        Assert.False(Yolo26Model.MatchesHash("different"u8, Yolo26Model.Sha256));
    }

    [Theory]
    [InlineData(640, 319, 640, 319, 0, 160, 0, 161)]
    [InlineData(319, 640, 319, 640, 160, 0, 161, 0)]
    [InlineData(320, 320, 640, 640, 0, 0, 0, 0)]
    [InlineData(1280, 641, 640, 320, 0, 160, 0, 160)]
    public void LetterboxCentersWithReferenceRounding(int width, int height, int resizedWidth, int resizedHeight,
        int left, int top, int right, int bottom)
    {
        var actual = Letterbox.For(width, height);
        Assert.Equal((resizedWidth, resizedHeight, left, top, right, bottom),
            (actual.ResizedWidth, actual.ResizedHeight, actual.Left, actual.Top, actual.Right, actual.Bottom));
    }

    [Fact]
    public void PreprocessingIsRgbNchwAndNormalizesBothImageAndFill()
    {
        using var bitmap = new SKBitmap(2, 1);
        bitmap.SetPixel(0, 0, new SKColor(250, 96, 21));
        bitmap.SetPixel(1, 0, new SKColor(31, 211, 105));
        using var png = bitmap.Encode(SKEncodedImageFormat.Png, 100);
        using var stream = png.AsStream();
        var (tensor, transform) = Letterbox.Prepare(stream, default);
        const int plane = 640 * 640;
        var start = transform.Top * 640;
        Assert.Equal(250f / 255f, tensor[start]);
        Assert.Equal(96f / 255f, tensor[plane + start]);
        Assert.Equal(21f / 255f, tensor[2 * plane + start]);
        Assert.Equal(31f / 255f, tensor[start + 639]);
        Assert.Equal(114f / 255f, tensor[0]);
    }

    [Fact]
    public void PreprocessingUsesExifOrientationBeforeLetterbox()
    {
        using var bitmap = new SKBitmap(160, 80);
        using (var canvas = new SKCanvas(bitmap))
        using (var paint = new SKPaint { Color = SKColors.Red })
        {
            canvas.Clear(SKColors.Blue);
            canvas.DrawRect(0, 0, 80, 80, paint);
        }
        using var jpeg = bitmap.Encode(SKEncodedImageFormat.Jpeg, 100);
        byte[] exif = Convert.FromHexString("FFE1002245786966000049492A0008000000010012010300010000000600000000000000");
        using var stream = new MemoryStream();
        stream.Write(jpeg.Span[..2]);
        stream.Write(exif);
        stream.Write(jpeg.Span[2..]);
        stream.Position = 0;
        var (tensor, transform) = Letterbox.Prepare(stream, default);
        Assert.Equal((80, 160, 160, 0), (transform.Width, transform.Height, transform.Left, transform.Top));
        Assert.True(tensor[100 * 640 + 320] > .95);
        Assert.True(tensor[540 * 640 + 320] < .05);
    }

    [Fact]
    public void DecodesChannelFirstCandidatesAndUsesClassAwareNmsBeforeReverseLetterbox()
    {
        var tensor = new float[13 * 8400];
        Put(tensor, 0, 0, .9f, 320, 160, 320, 240);
        Put(tensor, 1, 0, .8f, 321, 161, 320, 240);
        Put(tensor, 2, 1, .85f, 320, 160, 320, 240);
        Put(tensor, 3, 7, .5f, 120, 180, 40, 40);
        Put(tensor, 4, 3, .95f, float.NaN, 160, 10, 10);
        Put(tensor, 5, 4, .94f, 300, 160, float.PositiveInfinity, 10);
        Put(tensor, 6, 5, .93f, 300, 160, 0, 10);
        Put(tensor, 7, 6, .92f, 300, 40, 20, 20);
        Put(tensor, 8, 8, .91f, 400, 200, 20, 20);
        tensor[(4 + 3) * 8400 + 8] = float.NaN;
        var results = Yolo26Output.Decode(tensor, Letterbox.For(1280, 640));

        Assert.Equal(new int?[] { 0, 1 }, results.Select(item => item.ClassId));
        Assert.Equal(new double[] { .25, 0, .75, .375 }, results[0].Box);
        Assert.Equal(.9, results[0].Confidence, 6);
        Assert.Equal(1d, new PixelBox(1, 1, 3, 3).IoU(new PixelBox(1, 1, 3, 3)));
        Assert.Equal(1d / 3, new PixelBox(0, 0, 4, 4).IoU(new PixelBox(2, 0, 6, 4)), 8);
    }

    [Fact]
    public void SummarizesDistinctClassesAndPrefersDiseaseOverHealthy()
    {
        var tensor = new float[13 * 8400];
        Assert.Null(Yolo26Output.Summarize(Yolo26Output.Decode(tensor, Letterbox.For(640, 640))).Primary);
        Put(tensor, 0, 1, .99f, 50, 100, 30, 30);
        Assert.Equal("healthy", Yolo26Output.Summarize(Yolo26Output.Decode(tensor, Letterbox.For(640, 640))).Primary?.ClassName);
        Put(tensor, 1, 3, .91f, 120, 100, 30, 30);
        Put(tensor, 2, 3, .83f, 180, 100, 30, 30);
        Put(tensor, 3, 4, .79f, 240, 100, 30, 30);
        Put(tensor, 4, 2, .74f, 300, 100, 30, 30);
        var (primary, top) = Yolo26Output.Summarize(Yolo26Output.Decode(tensor, Letterbox.For(640, 640)));
        Assert.Equal("leaf_miner", primary?.ClassName);
        Assert.Equal(new[] { "healthy", "leaf_miner", "leaf_mold" }, top.Select(item => item.ClassName));
        Assert.False(primary?.IsLowConfidence);
    }

    [Fact]
    public void ReceiptRoundTripsTheFullReferenceDetectionLimit()
    {
        var kind = Yolo26Model.Classes[8];
        var detections = Enumerable.Range(0, 300).Select(index => new Detection(kind.Key, .87654321,
            [.1234567, .2345678, .5678 + index / 10000d, .8765432], 8, kind.Label, kind.Category)).ToArray();
        var result = new PredictionResponse(null, "model", Yolo26Model.Identity, null, [], 170.09, null, detections,
            ImageWidth: 1280, ImageHeight: 640);
        var receipts = new PredictionReceipts(new EphemeralDataProtectionProvider(), TimeProvider.System);
        var intent = Guid.NewGuid();
        var owner = Guid.NewGuid();
        var ticket = receipts.Issue(null, intent, new string('A', 64), "image/jpeg", null, result);
        output.WriteLine($"Protected 300-detection receipt length: {ticket.Length} characters.");
        Assert.InRange(ticket.Length, 16_001, SavePredictionUpload.MaxReceiptCharacters);
        var restored = Assert.IsType<PredictionReceipt>(receipts.Read(ticket, owner, intent)).Result;
        Assert.Equal(1280, restored.ImageWidth);
        Assert.Equal(640, restored.ImageHeight);
        Assert.Equal(detections.Length, restored.Detections.Count);
        Assert.All(detections.Zip(restored.Detections), pair =>
        {
            Assert.Equal(pair.First.Box, pair.Second.Box);
            Assert.Equal(pair.First.ClassId, pair.Second.ClassId);
            Assert.Equal(pair.First.Confidence, pair.Second.Confidence);
        });
    }

    private static void Put(float[] tensor, int index, int classId, float score, float x, float y, float width, float height)
    {
        tensor[index] = x;
        tensor[8400 + index] = y;
        tensor[2 * 8400 + index] = width;
        tensor[3 * 8400 + index] = height;
        tensor[(4 + classId) * 8400 + index] = score;
    }
}
