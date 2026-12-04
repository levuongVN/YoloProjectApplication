import { z } from "zod";
import { env } from "../config/env";
import { predictionResponse, type PredictionSession } from "../types/prediction";
import { apiClient } from "./apiClient";

const profile = z.object({
  id: z.uuid(), fullName: z.string().nullable(), avatarUrl: z.httpUrl().nullable(),
  role: z.enum(["user", "admin"]), createdAt: z.iso.datetime({ offset: true }),
});
const historyItem = z.object({
  id: z.uuid(), diseaseName: z.string().nullable(), predictedClass: z.string().nullable(),
  confidence: z.number().min(0).max(1).nullable(), modelVersion: z.string(),
  mode: z.enum(["mock", "model"]), createdAt: z.iso.datetime({ offset: true }),
  status: z.enum(["completed", "deleting"]), hasStoredImage: z.boolean(),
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

export async function getProfile(signal: AbortSignal) {
  return profile.parse((await apiClient.get("/users/me", { signal })).data);
}

export async function updateProfile(fullName: string, avatarUrl: string | null) {
  return profile.parse((await apiClient.put("/users/me", { fullName, avatarUrl })).data);
}

export async function getHistory(params: { page: number; query?: string; mode?: string }, signal: AbortSignal) {
  return historyPage.parse((await apiClient.get("/predictions", { params, signal })).data);
}

export async function getReport(id: string, signal: AbortSignal) {
  return report.parse((await apiClient.get(`/predictions/${encodeURIComponent(id)}/report`, { signal })).data);
}

export async function getImageUrl(id: string, signal: AbortSignal) {
  return imageUrl.parse((await apiClient.get(`/predictions/${encodeURIComponent(id)}/image`, { signal })).data);
}

export async function savePrediction(session: PredictionSession) {
  if (!session.intent || !session.result.receipt) throw new Error("Phiếu nhận diện không khả dụng.");
  const form = new FormData();
  form.set("image", session.file);
  form.set("intent", session.intent);
  form.set("receipt", session.result.receipt);
  return z.object({ id: z.uuid() }).parse((await apiClient.post("/predictions/save", form)).data);
}

export async function deletePrediction(id: string) {
  await apiClient.delete(`/predictions/${encodeURIComponent(id)}`);
}

export async function writeFeedback(id: string, data: Feedback, existing: boolean) {
  const reply = existing ? await apiClient.put(`/feedbacks/${encodeURIComponent(id)}`, data)
    : await apiClient.post("/feedbacks", { ...data, predictionId: id });
  return feedback.parse(reply.data);
}
