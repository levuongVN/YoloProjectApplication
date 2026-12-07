import { useQuery, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { z } from "zod";
import { apiClient } from "../../services/apiClient";
import { predictionResponse } from "../../types/prediction";
import { useAuth } from "../auth/authContext";

const count = z.number().int().nonnegative();
export const paged = <T extends z.ZodType>(item: T) => z.object({
  items: z.array(item), page: count, pageSize: count, total: count,
});
export const categories = z.enum(["fungal", "oomycete", "bacterial", "viral", "healthy", "pest", "other"]);
export const modes = z.enum(["model", "mock"]);
export const disease = z.object({
  id: z.uuid(), className: z.string(), category: categories, imageUrl: z.httpUrl().nullable(),
  isPublished: z.boolean(), updatedAt: z.string(), modelSupported: z.boolean(),
  info: predictionResponse.shape.disease.unwrap(), conditions: z.array(z.string()),
});
export type AdminDisease = z.infer<typeof disease>;
export const profile = z.object({
  id: z.uuid(), fullName: z.string().nullable(), avatarUrl: z.httpUrl().nullable(), role: z.enum(["admin", "user"]),
  createdAt: z.string(), updatedAt: z.string(),
});
export const feedback = z.object({
  id: z.uuid(), predictionId: z.uuid(), isCorrect: z.boolean(), suggestedClass: z.string().nullable(),
  comment: z.string().nullable(), createdAt: z.string(), predictedClass: z.string().nullable(),
  modelVersion: z.string(), mode: modes, predictedLabel: z.string().nullable(), suggestedLabel: z.string().nullable(),
});
export type AdminFeedback = z.infer<typeof feedback>;
export const dashboard = z.object({
  totalUsers: count, totalFeedback: count, totalDiseases: count, allSavedImages: count, periodSavedImages: count, periodBoxes: count,
  byDay: z.array(z.object({ date: z.string(), count })),
  byClass: z.array(z.object({ className: z.string(), count })),
  byMode: z.array(z.object({ mode: modes, count })),
  byDetectionClass: z.array(z.object({ className: z.string(), images: count, boxes: count })),
  feedbackByCorrectness: z.array(z.object({ isCorrect: z.boolean(), count })),
});
const evaluation = z.object({
  precision: z.number(), recall: z.number(), map50: z.number(), map50_95: z.number(),
  trainImages: count, validationImages: count, testImages: count, source: z.httpUrl(), split: z.string(),
});
export const model = z.object({
  id: z.uuid(), name: z.string(), version: z.string(), taskType: z.string(), isActive: z.boolean(), createdAt: z.string(),
  metrics: z.object({ evaluation: evaluation.optional() }),
});
const serviceCheck = z.object({
  status: z.enum(["available", "unavailable", "not_checked"]), checkedAt: z.string().nullable(),
  responseTimeMs: z.number().nonnegative().nullable(), failureCode: z.string().nullable(),
});
export const system = z.object({
  checkedAt: z.string(), checks: z.object({ database: serviceCheck, auth: serviceCheck, storage: serviceCheck }),
  api: z.literal("available"), database: z.string(), auth: z.string(), storage: z.string(),
  prediction: z.object({
    predictionMode: z.enum(["mock", "onnx"]), modelLoaded: z.boolean(), modelReady: z.boolean(),
    model: predictionResponse.shape.model.nullable(), failureCode: z.string().nullable(),
  }),
  official: z.object({
    model: predictionResponse.shape.model, precision: z.string(), runtime: z.string(), inputSize: count,
    artifactBytes: count, sha256: z.string(), confidence: z.number(), nmsIou: z.number(),
    classes: z.array(z.object({ id: count, key: z.string(), original: z.string(), label: z.string() })),
    parity: z.object({ images: count, matched: count, expected: count, meanIou: z.number(), minIou: z.number(), maxConfidenceDelta: z.number() }),
    benchmark: z.object({ machine: z.string(), date: z.string(), nativeMedianMs: z.number(), nativeP95Ms: z.number(), pipelineMedianMs: z.number() }),
  }),
});

export function useAdminForbidden(owner: string | undefined) {
  const cache = useQueryClient();
  return (error: unknown) => {
    if (isAxiosError(error) && error.response?.status === 403) {
      void cache.invalidateQueries({ queryKey: ["private", owner, "profile"], exact: true });
    }
  };
}

export function useAdmin<T>(resource: string, schema: z.ZodType<T>, params?: Record<string, string | number | boolean | undefined>) {
  const { session } = useAuth();
  const owner = session?.user.id;
  const onForbidden = useAdminForbidden(owner);
  return useQuery({
    queryKey: ["private", owner, "admin", resource, params],
    enabled: Boolean(owner), retry: false, gcTime: 0,
    queryFn: async ({ signal }) => {
      try {
        const response = await apiClient.get(`/admin/${resource}`, { signal, params, expectedAccount: owner });
        return schema.parse(response.status === 204 ? null : response.data);
      } catch (error) {
        onForbidden(error);
        throw error;
      }
    },
  });
}

export const categoryName = {
  fungal: "Nấm", oomycete: "Nấm giả", bacterial: "Vi khuẩn", viral: "Virus",
  healthy: "Khỏe mạnh", pest: "Sâu hại", other: "Khác",
} as const;
export const modeName = { model: "Model thật", mock: "Mô phỏng" };
export const number = new Intl.NumberFormat("vi-VN");
export const date = (value: string) => new Date(value).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" });
