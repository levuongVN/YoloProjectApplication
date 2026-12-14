export type ImageQualityIssue = "resolution" | "dark" | "bright" | "contrast" | "blur";

const defaults = {
  minShortEdge: 320,
  minBrightness: 48,
  maxBrightness: 220,
  minContrast: 18,
  minLaplacianVariance: 75,
};

export function imageQualityThresholds(values: Record<string, unknown>) {
  const read = (name: string, fallback: number, min: number, max: number) => {
    const raw = values[`VITE_IMAGE_QUALITY_${name}`];
    const value = raw === undefined ? fallback : Number(raw);
    if (!Number.isFinite(value) || value < min || value > max) {
      throw new Error(`VITE_IMAGE_QUALITY_${name} phải từ ${min} đến ${max}.`);
    }
    return value;
  };
  const result = {
    minShortEdge: read("MIN_SHORT_EDGE", defaults.minShortEdge, 1, 4096),
    minBrightness: read("MIN_BRIGHTNESS", defaults.minBrightness, 0, 255),
    maxBrightness: read("MAX_BRIGHTNESS", defaults.maxBrightness, 0, 255),
    minContrast: read("MIN_CONTRAST", defaults.minContrast, 0, 127.5),
    minLaplacianVariance: read("MIN_LAPLACIAN", defaults.minLaplacianVariance, 0, 1040400),
  };
  if (result.minBrightness >= result.maxBrightness) throw new Error("Ngưỡng sáng tối không hợp lệ.");
  return result;
}

export function measureImageQuality(rgba: Uint8ClampedArray, width: number, height: number) {
  const count = width * height;
  const luminance = new Float32Array(count);
  let sum = 0;
  let squares = 0;
  for (let pixel = 0; pixel < count; pixel++) {
    const index = pixel * 4;
    const alpha = rgba[index + 3] / 255;
    const value = (rgba[index] * 0.2126 + rgba[index + 1] * 0.7152 + rgba[index + 2] * 0.0722) * alpha
      + 255 * (1 - alpha);
    luminance[pixel] = value;
    sum += value;
    squares += value * value;
  }
  let edges = 0;
  let edgeSquares = 0;
  for (let row = 1; row < height - 1; row++) {
    for (let col = 1; col < width - 1; col++) {
      const index = row * width + col;
      const value = luminance[index - 1] + luminance[index + 1] + luminance[index - width]
        + luminance[index + width] - 4 * luminance[index];
      edges += value;
      edgeSquares += value * value;
    }
  }
  const brightness = sum / count;
  const interior = Math.max(0, width - 2) * Math.max(0, height - 2);
  return {
    brightness,
    contrast: Math.sqrt(Math.max(0, squares / count - brightness ** 2)),
    laplacianVariance: interior ? Math.max(0, edgeSquares / interior - (edges / interior) ** 2) : undefined,
  };
}

export function assessImageQuality(image: HTMLImageElement, thresholds = imageQualityThresholds(import.meta.env)) {
  const { naturalWidth: width, naturalHeight: height } = image;
  const issues: ImageQualityIssue[] = [];
  if (Math.min(width, height) < thresholds.minShortEdge) issues.push("resolution");
  const scale = Math.min(1, 256 / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return { issues };
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  const metrics = measureImageQuality(context.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height);
  if (metrics.brightness < thresholds.minBrightness) issues.push("dark");
  if (metrics.brightness > thresholds.maxBrightness) issues.push("bright");
  if (metrics.contrast < thresholds.minContrast) issues.push("contrast");
  // Low contrast alone does not demonstrate blur. The Laplacian is also unreliable on very small samples.
  if (metrics.contrast >= thresholds.minContrast && metrics.laplacianVariance !== undefined &&
      Math.min(canvas.width, canvas.height) >= 32 && metrics.laplacianVariance < thresholds.minLaplacianVariance) issues.push("blur");
  return { issues, metrics };
}
