// @vitest-environment jsdom
import { AxiosError } from "axios";
import { afterEach, describe, expect, it, vi } from "vitest";
import { parseEnvironment } from "../config/env";
import { predictionResponse } from "../types/prediction";
import { apiClient } from "./apiClient";
import { mockPredict } from "./mockPredictionService";
import { predict } from "./predictionService";

vi.mock("../config/env", async (load) => {
  const original = await load<typeof import("../config/env")>();
  return { ...original, env: { ...original.env, mode: "api" } };
});

const fixture = {
  id: null,
  mode: "model",
  model: { name: "Test", version: "1", taskType: "classification" },
  prediction: { className: "healthy", confidence: 0.95, isLowConfidence: false },
  topPredictions: [],
  inferenceTimeMs: 123,
  disease: null,
  detections: [],
};
const image = new File(["fixture"], "leaf.png", { type: "image/png" });

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("frontend configuration", () => {
  it("uses defaults and validates overrides", () => {
    expect(parseEnvironment({})).toEqual({ apiUrl: "http://localhost:5080/api", maxUploadMb: 5, mode: "api", supabase: null });
    expect(parseEnvironment({ VITE_API_URL: "/api", PROD: true }).apiUrl).toBe("/api");
    expect(() => parseEnvironment({ VITE_API_URL: "//another.example/api" })).toThrow();
    expect(parseEnvironment({ VITE_PREDICTION_MODE: "mock" }).mode).toBe("mock");
    expect(() => parseEnvironment({ VITE_PREDICTION_MODE: "mock", PROD: true })).toThrow("mô phỏng");
    expect(parseEnvironment({ VITE_API_URL: "https://api.example.test/api/", VITE_MAX_UPLOAD_MB: "2.5", VITE_PREDICTION_MODE: "api" }))
      .toEqual({ apiUrl: "https://api.example.test/api", maxUploadMb: 2.5, mode: "api", supabase: null });
    expect(() => parseEnvironment({ VITE_PREDICTION_MODE: "other" })).toThrow("VITE_PREDICTION_MODE");
    expect(() => parseEnvironment({ VITE_MAX_UPLOAD_MB: "6" })).toThrow("VITE_MAX_UPLOAD_MB");
    expect(() => parseEnvironment({ VITE_API_URL: "ftp://example.test" })).toThrow("VITE_API_URL");
  });
  it("requires the public key and rejects a Supabase backend credential in Vite configuration", () => {
    const values = { VITE_SUPABASE_URL: "https://project.example.test", VITE_PREDICTION_MODE: "api" };
    expect(() => parseEnvironment(values)).toThrow("publishable key");
    expect(() => parseEnvironment({ ...values, VITE_SUPABASE_PUBLISHABLE_KEY: "sb_secret_example" })).toThrow("publishable key");
    expect(parseEnvironment({ ...values, VITE_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_example" }).supabase)
      .toEqual({ url: values.VITE_SUPABASE_URL, publishableKey: "sb_publishable_example" });
  });
});

describe("prediction contract", () => {
  it("reads oriented YOLO26 boxes and keeps legacy classification responses", () => {
    const yolo = { ...fixture, model: { name: "YOLO26-M", version: "fp32-500087cc5768", taskType: "detection" },
      imageWidth: 320, imageHeight: 640, detections: [{ classId: 1, className: "healthy", confidence: .93,
        displayNameVi: "Lá khỏe", category: "healthy", box: [.1, .2, .7, .9] }] };
    expect(predictionResponse.parse(yolo)).toEqual(yolo);
    expect(predictionResponse.safeParse({ ...yolo, detections: [{ ...yolo.detections[0], box: [200, .2, .7, .9] }] }).success).toBe(false);
    expect(predictionResponse.safeParse({ ...yolo, imageHeight: undefined }).success).toBe(false);
    expect(predictionResponse.safeParse({ ...yolo, detections: [{ ...yolo.detections[0], classId: undefined }] }).success).toBe(false);
    expect(predictionResponse.parse(fixture)).toEqual(fixture);
  });

  it("sends multipart to the API, with storage disabled and an abort signal", async () => {
    const post = vi.spyOn(apiClient, "post").mockResolvedValue({ data: fixture });
    const { signal } = new AbortController();
    await expect(predict(image, "disease", signal)).resolves.toEqual(fixture);
    expect(post).toHaveBeenCalledWith("/predictions", expect.any(FormData), { signal });
    const body = post.mock.calls[0][1] as FormData;
    expect(body.get("image")).toBe(image);
    expect(body.get("saveResult")).toBe("false");
  });

  it("rejects invalid responses and distinguishes timeout", async () => {
    const post = vi.spyOn(apiClient, "post")
      .mockResolvedValueOnce({ data: { ...fixture, prediction: { ...fixture.prediction, confidence: 87 } } })
      .mockRejectedValueOnce(new AxiosError("timeout", "ECONNABORTED"));
    const { signal } = new AbortController();
    await expect(predict(image, "disease", signal)).rejects.toThrow("không hợp lệ");
    await expect(predict(image, "disease", signal)).rejects.toThrow("Quá thời gian");
    expect(post).toHaveBeenCalledTimes(2);
  });

  it("accepts mock responses with the same schema and supports cancellation", async () => {
    vi.useFakeTimers();
    const controller = new AbortController();
    const pending = mockPredict("empty", controller.signal);
    await vi.runAllTimersAsync();
    expect(predictionResponse.parse(await pending)).toMatchObject({ mode: "mock", prediction: null });
    const cancelled = expect(mockPredict("timeout", controller.signal)).rejects.toThrow();
    controller.abort();
    await cancelled;
    expect(vi.getTimerCount()).toBe(0);
  });
});
