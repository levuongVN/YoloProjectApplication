import blurry from "../../assets/photos/blurry.jpg";
import early from "../../assets/photos/early.jpg";
import healthy from "../../assets/photos/healthy.jpg";
import late from "../../assets/photos/late.jpg";
import maple from "../../assets/photos/maple.jpg";
import septoria from "../../assets/photos/sample-septoria.jpg";
import spiderMites from "../../assets/photos/sample-spider-mites.jpg";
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
  { id: "septoria", title: "Đốm lá Septoria", subtitle: "Ảnh tham khảo", url: septoria, photoClass: "septoria_leaf_spot",
    source: { author: "PlantVillage · Hughes và Salathé", license: "CC BY-SA 3.0 · đổi kích thước và nén JPEG",
      source: "https://github.com/spMohanty/PlantVillage-Dataset/blob/master/raw/color/Tomato___Septoria_leaf_spot/092bc641-e271-4bf6-bbe7-451fd3ffc6f1___JR_Sept.L.S%208484.JPG" } },
  { id: "nhen-do", title: "Nhện đỏ trên lá cà chua", subtitle: "Ảnh tham khảo", url: spiderMites, photoClass: "spider_mites",
    source: { author: "PlantVillage · Hughes và Salathé", license: "CC BY-SA 3.0 · đổi kích thước và nén JPEG",
      source: "https://github.com/spMohanty/PlantVillage-Dataset/blob/master/raw/color/Tomato___Spider_mites%20Two-spotted_spider_mite/002835d1-c18e-4471-aa6e-8d8c29585e9b___Com.G_SpM_FL%208584.JPG" } },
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
