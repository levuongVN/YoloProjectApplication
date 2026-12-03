export interface TopPrediction {
  className: string;
  displayName: string;
  confidence: number;
}

export interface PredictionResult {
  mode: "mock";
  imageUrl: string;
  predictedClass: string;
  displayNameVi: string;
  displayNameEn: string;
  confidence: number;
  isLowConfidence: boolean;
  inferenceTimeMs: number;
  modelName: string;
  modelVersion: string;
  topPredictions: TopPrediction[];
}

