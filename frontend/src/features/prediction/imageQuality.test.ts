import { expect, it } from "vitest";
import { imageQualityThresholds, measureImageQuality } from "./imageQuality";
import { jpegDimensions, prepareImageUpload } from "./prepareImageUpload";

const pixels = (values: number[]) => Uint8ClampedArray.from(values.flatMap((v) => [v, v, v, 255]));

it("measures luminance, contrast and a Laplacian with the four direct neighbors", () => {
  const uniform = measureImageQuality(pixels(Array(16).fill(32)), 4, 4);
  expect(uniform).toEqual({ brightness: 32, contrast: 0, laplacianVariance: 0 });
  const textured = measureImageQuality(pixels([0, 255, 0, 255, 0, 255, 0, 255, 0, 255, 0, 255, 0, 255, 0, 255]), 4, 4);
  expect(textured.brightness).toBeCloseTo(127.5, 10);
  expect(textured.contrast).toBeCloseTo(127.5, 10);
  expect(textured.laplacianVariance).toBe(260100);
  expect(measureImageQuality(pixels([0]), 1, 1).laplacianVariance).toBeUndefined();
});

it("accepts explicit quality thresholds and rejects an inverted brightness range", () => {
  expect(imageQualityThresholds({ VITE_IMAGE_QUALITY_MIN_LAPLACIAN: "120" }).minLaplacianVariance).toBe(120);
  expect(() => imageQualityThresholds({ VITE_IMAGE_QUALITY_MIN_BRIGHTNESS: "230" })).toThrow();
});

it("reads JPEG dimensions across metadata and rejects a truncated frame header", () => {
  const buffer = Uint8Array.of(0xff, 0xd8, 0xff, 0xe0, 0, 4, 65, 66, 0xff, 0xc2, 0, 8, 8, 0, 48, 1, 0, 3);
  expect(jpegDimensions(buffer)).toEqual({ width: 256, height: 48 });
  expect(jpegDimensions(buffer.subarray(0, 14))).toBeUndefined();
});

it("keeps the exact original File for supported in-limit uploads and rejects disguised HEIC", async () => {
  const signal = new AbortController().signal;
  const jpeg = new File([Uint8Array.of(0xff, 0xd8, 0xff, 0xd9)], "leaf.jpeg", { type: "image/jpeg" });
  expect(await prepareImageUpload(jpeg, 5, signal)).toEqual({ file: jpeg, resized: false });
  const wrong = new File(["heic"], "capture.heic", { type: "image/jpeg" });
  await expect(prepareImageUpload(wrong, 5, signal)).rejects.toThrow("HEIC/HEIF");
  const fake = new File(["heic"], "capture.jpg", { type: "image/jpeg" });
  await expect(prepareImageUpload(fake, 5, signal)).rejects.toThrow("Nội dung tệp");
});
