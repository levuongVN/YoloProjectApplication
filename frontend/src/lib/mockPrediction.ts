import type { PredictionResult } from "../types/prediction";

export async function createMockPrediction(imageUrl: string): Promise<PredictionResult> {
  await new Promise((resolve) => window.setTimeout(resolve, 1800));
  const result: PredictionResult = {
    mode: "mock",
    imageUrl,
    predictedClass: "early_blight",
    displayNameVi: "Bệnh đốm vòng",
    displayNameEn: "Early blight",
    confidence: 0.87,
    isLowConfidence: false,
    inferenceTimeMs: 148,
    modelName: "Mock Tomato Leaf",
    modelVersion: "mock-0.1",
    topPredictions: [
      { className: "early_blight", displayName: "Đốm vòng", confidence: 0.87 },
      { className: "septoria_leaf_spot", displayName: "Đốm lá Septoria", confidence: 0.08 },
      { className: "healthy", displayName: "Lá khỏe", confidence: 0.05 },
    ],
  };
  sessionStorage.setItem("tomatocare:mock-result", JSON.stringify(result));
  return result;
}

export function readMockPrediction(): PredictionResult | null {
  const raw = sessionStorage.getItem("tomatocare:mock-result");
  if (!raw) return null;
  try { return JSON.parse(raw) as PredictionResult; } catch { return null; }
}
