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
  info: predictionResponse.shape.disease.unwrap(),
});
const catalogPage = z.object({
  items: z.array(catalogRow),
  total: z.number().int().nonnegative(),
});

export async function listDiseases(signal: AbortSignal): Promise<CatalogDisease[]> {
  const { mockCatalog } = await import("../features/disease-library/mockCatalog");
  if (env.mode === "mock") return mockCatalog;

  const byClass = new Map(mockCatalog.map((row) => [row.className, row]));
  const pageSize = 48;
  const items: CatalogDisease[] = [];
  let page = 1;
  while (!signal.aborted) {
    const { data } = await apiClient.get<unknown>("/diseases", { params: { page, pageSize }, signal });
    const result = catalogPage.parse(data);
    for (const row of result.items) {
      if (!row.isPublished) continue;
      const example = byClass.get(row.className.toLowerCase().replace(/^tomato___/, ""));
      items.push({ ...row, category: example?.category ?? "Khác", visual: example?.visual });
    }
    if (result.items.length < pageSize || page * pageSize >= result.total) return items;
    page += 1;
  }
  signal.throwIfAborted();
  return items;
}
