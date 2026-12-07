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

export function filterCatalog(rows: CatalogDisease[], query: string, category: Category | "Tất cả") {
  const term = normalizeSearch(query);
  return rows.filter(({ category: group, info }) => (category === "Tất cả" || group === category) &&
    [info.displayNameVi, info.displayNameEn].some((name) => normalizeSearch(name).includes(term)));
}
