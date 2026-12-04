import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { env } from "../config/env";
import { apiClient } from "../services/apiClient";
import { predictionResponse } from "../types/prediction";

const health = z.object({
  status: z.literal("ok"),
  predictionMode: z.enum(["mock", "onnx"]),
  modelReady: z.boolean(),
  modelLoaded: z.boolean(),
  model: predictionResponse.shape.model.nullable(),
});

export function usePredictionHealth() {
  return useQuery({
    queryKey: ["prediction-health"],
    enabled: env.mode === "api",
    retry: false,
    staleTime: 30_000,
    queryFn: async ({ signal }) => health.parse((await apiClient.get("/health", { signal })).data),
  });
}
