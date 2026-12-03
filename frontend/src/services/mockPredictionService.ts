import type { PredictionResult } from "../types/prediction";
import { earlyBlightInfo, lateBlightInfo } from "../features/disease-library/mockCatalog";

export const mockScenarios = {
  disease: "Bệnh · độ tin cậy cao",
  lateBlight: "Bệnh mốc sương",
  healthy: "Lá khỏe",
  lowConfidence: "Độ tin cậy thấp",
  empty: "Không có kết quả",
  apiError: "Lỗi API",
  timeout: "Quá thời gian",
};
export type MockScenario = keyof typeof mockScenarios;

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
  const late = scenario === "lateBlight";
  const earlyCandidate = { className: "early_blight", displayName: "Đốm vòng" };
  const first = healthy
    ? { className: "healthy", displayName: "Lá khỏe", confidence: 0.94 }
    : late ? { className: "late_blight", displayName: "Mốc sương", confidence: 0.89 }
    : { ...earlyCandidate, confidence: low ? 0.42 : 0.87 };
  return {
    id: null,
    mode: "mock",
    model: { name: "Mock Tomato Leaf", version: "mock-0.2", taskType: "classification" },
    prediction: scenario === "empty" ? null : {
      className: first.className, confidence: first.confidence, isLowConfidence: low,
    },
    topPredictions: scenario === "empty" ? [] : [
      first,
      late ? { ...earlyCandidate, confidence: 0.07 } : { className: "septoria_leaf_spot", displayName: "Đốm lá Septoria", confidence: low ? 0.33 : healthy ? 0.04 : 0.08 },
      { className: healthy ? "early_blight" : "healthy", displayName: healthy ? "Đốm vòng" : "Lá khỏe", confidence: low ? 0.25 : healthy ? 0.02 : late ? 0.04 : 0.05 },
    ],
    disease: scenario === "disease" ? earlyBlightInfo : late ? lateBlightInfo : null,
    inferenceTimeMs: 148,
    detections: [],
  };
}
