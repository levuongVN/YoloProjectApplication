using SkiaSharp;

namespace TomatoCare.Api.Services;

public sealed class ImageValidator
{
    public const int MaxImageBytes = 5 * 1024 * 1024;
    public const int MaxRequestBytes = 6 * 1024 * 1024;
    private const int MaxPixels = 20_000_000;
    private readonly SemaphoreSlim _decoderSlots = new(2, 2);

    public async Task<(int? Failure, string? MediaType)> CheckAsync(IFormFile file, CancellationToken cancellation)
    {
        if (file.Length > MaxImageBytes) return (413, null);
        if (file.Length == 0) return (400, null);
        if (!await _decoderSlots.WaitAsync(0, cancellation)) return (429, null);

        try
        {
            // Request size is bounded independently of the decoder and the original file name.
            using var input = file.OpenReadStream();
            using var codec = SKCodec.Create(input);
            var mediaType = codec?.EncodedFormat switch
            {
                SKEncodedImageFormat.Jpeg => "image/jpeg",
                SKEncodedImageFormat.Png => "image/png",
                SKEncodedImageFormat.Webp => "image/webp",
                _ => null,
            };
            if (codec is null || mediaType is null) return (400, null);
            var info = codec.Info;
            if (info.Width <= 0 || info.Height <= 0 || (long)info.Width * info.Height > MaxPixels)
                return (400, null);
            if (codec.FrameCount > 1) return (400, null);
            var pixels = new SKImageInfo(info.Width, info.Height, SKColorType.Rgba8888, SKAlphaType.Premul);
            using var bitmap = new SKBitmap(pixels);
            var result = codec.GetPixels(pixels, bitmap.GetPixels());
            return result == SKCodecResult.Success ? (null, mediaType) : (400, null);
        }
        finally
        {
            _decoderSlots.Release();
        }
    }
}
