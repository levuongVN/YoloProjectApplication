import { z } from "zod";
import type { ImageQualityIssue } from "../features/prediction/imageQuality";

const confidence = z.number().min(0).max(1);
const candidate = z.object({ className: z.string().min(1), confidence });
const box = z.number().min(0).max(1);
export const detectionCategory = z.enum(["fungal", "oomycete", "bacterial", "viral", "healthy", "pest", "other"]);
const detection = candidate.extend({
  classId: z.number().int().min(0).max(8).optional(),
  displayNameVi: z.string().min(1).optional(),
  category: detectionCategory.optional(),
  box: z.tuple([box, box, box, box]).refine(([x1, y1, x2, y2]) => x1 < x2 && y1 < y2),
});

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
  detections: z.array(detection).max(300),
  imageWidth: z.number().int().positive().optional(),
  imageHeight: z.number().int().positive().optional(),
}).refine((result) => result.model.taskType === "detection" || result.detections.length === 0)
  .refine((result) => (result.imageWidth === undefined) === (result.imageHeight === undefined))
  .refine((result) => result.model.name !== "YOLO26-M" ||
    result.mode === "model" && result.model.taskType === "detection" && !!result.imageWidth && !!result.imageHeight &&
    result.imageWidth * result.imageHeight <= 20_000_000 && result.detections.every((item) => item.classId !== undefined));

export type PredictionResult = z.infer<typeof predictionResponse>;
export type Detection = z.infer<typeof detection>;
export type PredictionDraft = { choice?: "yes" | "no"; note: string };
export type PredictionSession = {
  file: File; dimensions?: { width: number; height: number }; result: PredictionResult;
  intent?: string; owner?: string; draft?: PredictionDraft; imageQualityIssues?: ImageQualityIssue[];
};
