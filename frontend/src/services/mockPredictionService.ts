import type { PredictionResult } from "../types/prediction";

export const mockScenarios = {
  disease: "Bệnh · độ tin cậy cao",
  healthy: "Lá khỏe",
  lowConfidence: "Độ tin cậy thấp",
  empty: "Không có kết quả",
  apiError: "Lỗi API",
  timeout: "Quá thời gian",
};
export type MockScenario = keyof typeof mockScenarios;

const disease: NonNullable<PredictionResult["disease"]> = {
  displayNameVi: "Bệnh đốm vòng",
  displayNameEn: "Early blight",
  description: "Ví dụ minh họa cách trình bày thông tin bệnh trên báo cáo.",
  symptoms: ["Đốm nâu có các vòng đồng tâm trên lá già."],
  causes: [],
  treatment: ["Nhờ cán bộ nông nghiệp xác nhận trước khi xử lý."],
  prevention: [],
  referenceSources: [],
};

export async function mockPredict(scenario: MockScenario, signal: AbortSignal): Promise<PredictionResult> {
  await new Promise<void>((resolve, reject) => {
    const cancel = () => {
      window.clearTimeout(timer);
      reject(signal.reason);
    };
    const timer = window.setTimeout(() => {
      signal.removeEventListener("abort", cancel);
      resolve();
    }, scenario === "timeout" ? 1500 : 650);
    if (signal.aborted) cancel();
    else signal.addEventListener("abort", cancel, { once: true });
  });

  if (scenario === "apiError") throw new Error("Dịch vụ nhận diện đang gặp lỗi. Vui lòng thử lại.");
  if (scenario === "timeout") throw new Error("Quá thời gian xử lý ảnh. Vui lòng thử lại.");

  const healthy = scenario === "healthy";
  const low = scenario === "lowConfidence";
  const first = healthy
    ? { className: "healthy", displayName: "Lá khỏe", confidence: 0.94 }
    : { className: "early_blight", displayName: "Đốm vòng", confidence: low ? 0.42 : 0.87 };
  return {
    id: null,
    mode: "mock",
    model: { name: "Mock Tomato Leaf", version: "mock-0.2", taskType: "classification" },
    prediction: scenario === "empty" ? null : {
      className: first.className, confidence: first.confidence, isLowConfidence: low,
    },
    topPredictions: scenario === "empty" ? [] : [
      first,
      { className: "septoria_leaf_spot", displayName: "Đốm lá Septoria", confidence: low ? 0.33 : healthy ? 0.04 : 0.08 },
      { className: healthy ? "early_blight" : "healthy", displayName: healthy ? "Đốm vòng" : "Lá khỏe", confidence: low ? 0.25 : healthy ? 0.02 : 0.05 },
    ],
    disease: scenario === "disease" ? disease : null,
    inferenceTimeMs: 148,
    detections: [],
  };
}
