import { z } from "zod";

const confidence = z.number().min(0).max(1);
const candidate = z.object({ className: z.string().min(1), confidence });
const box = z.number().min(0).max(1);

export const predictionResponse = z.object({
  id: z.string().nullable(),
  mode: z.enum(["mock", "model"]),
  model: z.object({
    name: z.string().min(1),
    version: z.string().min(1),
    taskType: z.enum(["classification", "detection"]),
  }),
  prediction: candidate.extend({ isLowConfidence: z.boolean() }).nullable(),
  topPredictions: z.array(candidate.extend({ displayName: z.string().optional() })).max(3),
  inferenceTimeMs: z.number().nonnegative(),
  disease: z.object({
    displayNameVi: z.string().min(1),
    displayNameEn: z.string().min(1),
    description: z.string(),
    symptoms: z.array(z.string()),
    causes: z.array(z.string()),
    treatment: z.array(z.string()),
    prevention: z.array(z.string()),
    referenceSources: z.array(z.object({ title: z.string(), url: z.httpUrl() })),
  }).nullable(),
  receipt: z.string().min(1).optional(),
  detections: z.array(candidate.extend({
    box: z.tuple([box, box, box, box]).refine(([x1, y1, x2, y2]) => x1 < x2 && y1 < y2),
  })),
}).refine((result) => result.model.taskType === "detection" || result.detections.length === 0);

export type PredictionResult = z.infer<typeof predictionResponse>;
export type PredictionDraft = { choice?: "yes" | "no"; note: string };
export type PredictionSession = {
  file: File; dimensions?: { width: number; height: number }; result: PredictionResult;
  intent?: string; owner?: string; draft?: PredictionDraft;
};
