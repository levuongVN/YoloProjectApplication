import blurry from "../../assets/photos/blurry.jpg";
import early from "../../assets/photos/early.jpg";
import healthy from "../../assets/photos/healthy.jpg";
import late from "../../assets/photos/late.jpg";
import type { MockScenario } from "../../services/mockPredictionService";

export type SampleImage = {
  id: string; title: string; subtitle: string; url: string; scenario: MockScenario; photoClass?: string;
};

export const samples: SampleImage[] = [
  { id: "dom-vong", title: "Đốm vòng", subtitle: "Early Blight", url: early, scenario: "disease", photoClass: "early_blight" },
  { id: "moc-suong", title: "Mốc sương", subtitle: "Late Blight", url: late, scenario: "lateBlight", photoClass: "late_blight" },
  { id: "la-khoe", title: "Lá khỏe mạnh", subtitle: "Healthy Leaf", url: healthy, scenario: "healthy", photoClass: "healthy" },
  { id: "anh-mo", title: "Ảnh mờ", subtitle: "Ví dụ ảnh thiếu nét", url: blurry, scenario: "lowConfidence" },
];

export async function loadSample(sample: SampleImage, signal: AbortSignal): Promise<File> {
  const response = await fetch(sample.url, { signal });
  if (!response.ok) throw new Error("Sample image unavailable");
  const blob = await response.blob();
  signal.throwIfAborted();
  return new File([blob], `mau-${sample.id}.jpg`, { type: "image/jpeg" });
}
