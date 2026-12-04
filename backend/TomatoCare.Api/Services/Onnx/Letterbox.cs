using SkiaSharp;

namespace TomatoCare.Api.Services.Onnx;

internal readonly record struct Letterbox(int Width, int Height, int ResizedWidth, int ResizedHeight,
    double Scale, int Left, int Top, int Right, int Bottom)
{
    internal static Letterbox For(int width, int height)
    {
        const int side = Yolo26Model.Side;
        var scale = Math.Min((double)side / width, (double)side / height);
        var resizedWidth = Math.Max(1, (int)Math.Round(width * scale));
        var resizedHeight = Math.Max(1, (int)Math.Round(height * scale));
        var left = (side - resizedWidth) / 2;
        var top = (side - resizedHeight) / 2;
        return new(width, height, resizedWidth, resizedHeight, scale, left, top,
            side - resizedWidth - left, side - resizedHeight - top);
    }

    internal static (float[] Tensor, Letterbox Transform) Prepare(Stream input, CancellationToken cancellation)
    {
        using var codec = SKCodec.Create(input) ?? throw new InvalidDataException("Image decoder could not open the validated image.");
        var origin = codec.EncodedOrigin;
        var info = new SKImageInfo(codec.Info.Width, codec.Info.Height, SKColorType.Rgba8888, SKAlphaType.Unpremul);
        using var bitmap = new SKBitmap(info);
        if (codec.GetPixels(info, bitmap.GetPixels()) != SKCodecResult.Success)
            throw new InvalidDataException("Image decoder could not read the validated image.");

        var rotated = origin is SKEncodedOrigin.LeftTop or SKEncodedOrigin.RightTop or
            SKEncodedOrigin.RightBottom or SKEncodedOrigin.LeftBottom;
        var transform = rotated ? For(info.Height, info.Width) : For(info.Width, info.Height);
        var src = bitmap.GetPixelSpan();
        const int side = Yolo26Model.Side;
        const int plane = side * side;
        var tensor = new float[3 * plane];
        Array.Fill(tensor, 114f / 255f);
        var columns = Enumerable.Range(0, transform.ResizedWidth)
            .Select(x => Sample.For(x, transform.Width, transform.ResizedWidth)).ToArray();
        for (int y = 0; y < transform.ResizedHeight; y++)
        {
            cancellation.ThrowIfCancellationRequested();
            var row = Sample.For(y, transform.Height, transform.ResizedHeight);
            for (int x = 0; x < columns.Length; x++)
            {
                var column = columns[x];
                var topLeft = PixelOffset(column.First, row.First, info.Width, info.Height, bitmap.RowBytes, origin);
                var topRight = PixelOffset(column.Second, row.First, info.Width, info.Height, bitmap.RowBytes, origin);
                var bottomLeft = PixelOffset(column.First, row.Second, info.Width, info.Height, bitmap.RowBytes, origin);
                var bottomRight = PixelOffset(column.Second, row.Second, info.Width, info.Height, bitmap.RowBytes, origin);
                var target = (y + transform.Top) * side + x + transform.Left;
                for (int channel = 0; channel < 3; channel++)
                {
                    var upper = src[topLeft + channel] + (src[topRight + channel] - src[topLeft + channel]) * column.Fraction;
                    var lower = src[bottomLeft + channel] + (src[bottomRight + channel] - src[bottomLeft + channel]) * column.Fraction;
                    tensor[channel * plane + target] = (float)Math.Round(upper + (lower - upper) * row.Fraction) / 255f;
                }
            }
        }
        return (tensor, transform);
    }

    private static int PixelOffset(int x, int y, int width, int height, int stride, SKEncodedOrigin origin)
    {
        var (column, row) = origin switch
        {
            SKEncodedOrigin.TopRight => (width - 1 - x, y),
            SKEncodedOrigin.BottomRight => (width - 1 - x, height - 1 - y),
            SKEncodedOrigin.BottomLeft => (x, height - 1 - y),
            SKEncodedOrigin.LeftTop => (y, x),
            SKEncodedOrigin.RightTop => (y, height - 1 - x),
            SKEncodedOrigin.RightBottom => (width - 1 - y, height - 1 - x),
            SKEncodedOrigin.LeftBottom => (width - 1 - y, x),
            _ => (x, y),
        };
        return row * stride + column * 4;
    }

    private readonly record struct Sample(int First, int Second, double Fraction)
    {
        internal static Sample For(int target, int from, int to)
        {
            var coordinate = Math.Clamp((target + 0.5) * from / to - 0.5, 0, from - 1);
            var first = (int)coordinate;
            return new(first, Math.Min(first + 1, from - 1), coordinate - first);
        }
    }
}
