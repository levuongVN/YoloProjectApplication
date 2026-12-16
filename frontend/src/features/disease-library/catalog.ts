import type { LeafVisual } from "../../components/ui/LeafIllustration";
import type { PredictionResult } from "../../types/prediction";

export type DiseaseInfo = NonNullable<PredictionResult["disease"]>;
export type Category = "Nấm" | "Nấm giả" | "Vi khuẩn" | "Virus" | "Khỏe mạnh" | "Sâu hại" | "Khác";
export type CatalogDisease = {
  id: string;
  className: string;
  info: DiseaseInfo;
  category: Category;
  visual?: LeafVisual;
  imageUrl?: string | null;
  conditions?: string[];
  modelSupported?: boolean;
};

export function normalizeSearch(value: string) {
  return value.trim().normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replaceAll("đ", "d");
}

export type AiScope = "tat-ca" | "ho-tro" | "tra-cuu";

export function filterCatalog(rows: CatalogDisease[], query: string, category: Category | "Tất cả", scope: AiScope = "tat-ca") {
  const term = normalizeSearch(query);
  return rows.filter(({ category: group, info, modelSupported }) => (category === "Tất cả" || group === category) &&
    (scope === "tat-ca" || modelSupported === (scope === "ho-tro")) &&
    [info.displayNameVi, info.displayNameEn].some((name) => normalizeSearch(name).includes(term)));
}
