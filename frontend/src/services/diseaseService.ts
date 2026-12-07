import { z } from "zod";
import { env } from "../config/env";
import type { CatalogDisease } from "../features/disease-library/catalog";
import { predictionResponse } from "../types/prediction";
import { apiClient } from "./apiClient";

const catalogRow = z.object({
  id: z.string(),
  className: z.string(),
  imageUrl: z.httpUrl().nullable(),
  isPublished: z.boolean(),
  category: z.enum(["fungal", "oomycete", "bacterial", "viral", "healthy", "pest", "other"]),
  conditions: z.array(z.string()),
  modelSupported: z.boolean().optional(),
  info: predictionResponse.shape.disease.unwrap(),
});
export const categoryLabels = {
  fungal: "Nấm", oomycete: "Nấm giả", bacterial: "Vi khuẩn", viral: "Virus",
  healthy: "Khỏe mạnh", pest: "Sâu hại", other: "Khác",
} as const;
const catalogPage = z.object({
  items: z.array(catalogRow),
  total: z.number().int().nonnegative(),
});

export async function listDiseases(signal: AbortSignal): Promise<CatalogDisease[]> {
  if (env.mode === "mock") return (await import("../features/disease-library/mockCatalog")).mockCatalog;

  const pageSize = 48;
  const items: CatalogDisease[] = [];
  let page = 1;
  while (!signal.aborted) {
    const { data } = await apiClient.get<unknown>("/diseases", { params: { page, pageSize }, signal });
    const result = catalogPage.parse(data);
    for (const row of result.items) {
      if (!row.isPublished) continue;
      items.push({ ...row, category: categoryLabels[row.category] });
    }
    if (result.items.length < pageSize || page * pageSize >= result.total) return items;
    page += 1;
  }
  signal.throwIfAborted();
  return items;
}
