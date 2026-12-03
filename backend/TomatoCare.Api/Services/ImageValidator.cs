using SkiaSharp;

namespace TomatoCare.Api.Services;

public sealed class ImageValidator
{
    public const int MaxImageBytes = 5 * 1024 * 1024;
    public const int MaxRequestBytes = 6 * 1024 * 1024;
    private const int MaxPixels = 20_000_000;
    private readonly SemaphoreSlim _decoderSlots = new(2, 2);

    public async Task<int?> CheckAsync(IFormFile file, CancellationToken cancellation)
    {
        if (file.Length > MaxImageBytes) return 413;
        if (file.Length == 0) return 400;
        if (!await _decoderSlots.WaitAsync(0, cancellation)) return 429;

        try
        {
            // Request size is bounded independently of the decoder and the original file name.
            using var input = file.OpenReadStream();
            using var codec = SKCodec.Create(input);
            if (codec is null || codec.EncodedFormat is not
                (SKEncodedImageFormat.Jpeg or SKEncodedImageFormat.Png or SKEncodedImageFormat.Webp))
                return 400;
            var info = codec.Info;
            if (info.Width <= 0 || info.Height <= 0 || (long)info.Width * info.Height > MaxPixels)
                return 400;
            if (codec.FrameCount > 1) return 400;
            var pixels = new SKImageInfo(info.Width, info.Height, SKColorType.Rgba8888, SKAlphaType.Premul);
            using var bitmap = new SKBitmap(pixels);
            var result = codec.GetPixels(pixels, bitmap.GetPixels());
            return result == SKCodecResult.Success ? null : 400;
        }
        finally
        {
            _decoderSlots.Release();
        }
    }
}
