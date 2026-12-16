import blurry from "../../assets/photos/blurry.jpg";
import early from "../../assets/photos/early.jpg";
import healthy from "../../assets/photos/healthy.jpg";
import late from "../../assets/photos/late.jpg";
import maple from "../../assets/photos/maple.jpg";
import { getDiseasePhoto } from "../disease-library/diseasePhotos";
import type { MockScenario } from "../../services/mockPredictionService";

export type SampleImage = {
  id: string; title: string; subtitle: string; url: string; scenario?: MockScenario; photoClass?: string; source?: { author: string; license: string; source: string };
};

export const samples: SampleImage[] = [
  { id: "dom-vong", title: "Đốm vòng", subtitle: "Early Blight", url: early, scenario: "disease", photoClass: "early_blight" },
  { id: "moc-suong", title: "Mốc sương", subtitle: "Mẫu có nhiều vùng", url: late, scenario: "lateBlight", photoClass: "late_blight" },
  { id: "la-khoe", title: "Lá khỏe mạnh", subtitle: "Healthy Leaf", url: healthy, scenario: "healthy", photoClass: "healthy" },
  { id: "anh-mo", title: "Ảnh mờ", subtitle: "Ví dụ ảnh thiếu nét", url: blurry, scenario: "lowConfidence", photoClass: "healthy" },
  ...([
    ["sau-ve-bua", "Sâu vẽ bùa", "leaf_miner"],
    ["moc-la", "Mốc lá", "leaf_mold"],
    ["kham-la", "Khảm lá", "mosaic_virus"],
    ["xoan-vang-la", "Xoăn vàng lá", "tomato_yellow_leaf_curl_virus"],
  ] as const).flatMap(([id, title, photoClass]) => {
    const photo = getDiseasePhoto(photoClass);
    return photo ? [{ id, title, photoClass, subtitle: "Ảnh tham khảo", url: photo.url }] : [];
  }),
  { id: "la-phong", title: "Lá phong", subtitle: "Ví dụ ngoài phạm vi", url: maple,
    source: { author: "Henrique Pinto", license: "CC0", source: "https://commons.wikimedia.org/wiki/File:Maple_leaf_(45620667192).jpg" } },
];

export async function loadSample(sample: SampleImage, signal: AbortSignal): Promise<File> {
  const response = await fetch(sample.url, { signal });
  if (!response.ok) throw new Error("Sample image unavailable");
  const blob = await response.blob();
  signal.throwIfAborted();
  return new File([blob], `mau-${sample.id}.jpg`, { type: "image/jpeg" });
}
