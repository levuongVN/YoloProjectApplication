import { z } from "zod";
import { env } from "../config/env";
import { detectionCategory, predictionResponse, type PredictionSession } from "../types/prediction";
import { apiClient } from "./apiClient";

const profile = z.object({
  id: z.uuid(), fullName: z.string().nullable(), avatarUrl: z.httpUrl().nullable(),
  role: z.enum(["user", "admin"]), createdAt: z.iso.datetime({ offset: true }),
});
const historyItem = z.object({
  id: z.uuid(), diseaseName: z.string().nullable(), predictedClass: z.string().nullable(),
  confidence: z.number().min(0).max(1).nullable(), modelVersion: z.string(),
  mode: z.enum(["mock", "model"]), createdAt: z.iso.datetime({ offset: true }),
  status: z.enum(["completed", "deleting"]), hasStoredImage: z.boolean(), isLowConfidence: z.boolean(),
  taskType: predictionResponse.shape.model.shape.taskType.nullish(), diseaseCategory: detectionCategory.nullish(),
  title: z.string().nullish(), personalNote: z.string().nullish(),
});
const historyPage = z.object({
  items: z.array(historyItem), page: z.number(), pageSize: z.number(), total: z.number(),
});
const feedback = z.object({ isCorrect: z.boolean(), comment: z.string().nullable(), suggestedClass: z.string().nullable() });
const report = z.object({ item: historyItem, result: predictionResponse, feedback: feedback.nullable() });
const signedImage = z.url({ protocol: /^https?$/ }).refine((value) => {
  const url = new URL(value);
  return env.supabase && url.origin === new URL(env.supabase.url).origin &&
    !url.username && !url.password && !url.hash &&
    url.pathname.startsWith("/storage/v1/object/sign/prediction-images/") && !!url.searchParams.get("token");
});
const imageUrl = z.object({ url: signedImage, expiresIn: z.number().positive() });

export type HistoryItem = z.infer<typeof historyItem>;
export type Feedback = z.infer<typeof feedback>;
export type HistoryFilters = { query?: string; mode?: string; diseaseId?: string; from?: string; to?: string };

export async function getProfile(signal: AbortSignal, expectedAccount?: string) {
  return profile.parse((await apiClient.get("/users/me", { signal, expectedAccount })).data);
}

export async function updateProfile(fullName: string, avatarUrl: string | null, expectedAccount?: string) {
  return profile.parse((await apiClient.put("/users/me", { fullName, avatarUrl }, { expectedAccount })).data);
}

export async function getHistory(params: HistoryFilters & { page: number }, signal: AbortSignal, expectedAccount: string) {
  return historyPage.parse((await apiClient.get("/predictions", { params, signal, expectedAccount })).data);
}

export async function getReport(id: string, signal: AbortSignal, expectedAccount?: string) {
  return report.parse((await apiClient.get(`/predictions/${encodeURIComponent(id)}/report`, { signal, expectedAccount })).data);
}

export async function getImageUrl(id: string, signal: AbortSignal, expectedAccount?: string) {
  return imageUrl.parse((await apiClient.get(`/predictions/${encodeURIComponent(id)}/image`, { signal, expectedAccount })).data);
}

export async function savePrediction(session: PredictionSession, expectedAccount: string) {
  if (!session.intent || !session.result.receipt) throw new Error("Phiếu nhận diện không khả dụng.");
  const form = new FormData();
  form.set("image", session.file);
  form.set("intent", session.intent);
  form.set("receipt", session.result.receipt);
  return z.object({ id: z.uuid() }).parse((await apiClient.post("/predictions/save", form, { expectedAccount })).data);
}

export async function deletePrediction(id: string, expectedAccount: string) {
  await apiClient.delete(`/predictions/${encodeURIComponent(id)}`, { expectedAccount });
}

export async function writeFeedback(id: string, data: Feedback, existing: boolean, expectedAccount: string) {
  const reply = existing ? await apiClient.put(`/feedbacks/${encodeURIComponent(id)}`, data, { expectedAccount })
    : await apiClient.post("/feedbacks", { ...data, predictionId: id }, { expectedAccount });
  return feedback.parse(reply.data);
}

const metadata = z.object({ title: z.string().nullable(), personalNote: z.string().nullable() });
export type HistoryMetadata = z.infer<typeof metadata>;

export async function updateHistoryMetadata(id: string, data: HistoryMetadata, expectedAccount: string) {
  const response = await apiClient.put(`/predictions/${encodeURIComponent(id)}/metadata`, data, { expectedAccount });
  return metadata.parse(response.data);
}

export async function exportHistoryCsv(filter: HistoryFilters, expectedAccount: string) {
  const response = await apiClient.get<Blob>("/predictions/export", { params: filter, expectedAccount, responseType: "blob" });
  return { blob: response.data, truncated: response.headers["x-history-export-truncated"] === "true" };
}
