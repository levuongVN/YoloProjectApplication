import blurry from "../../assets/samples/blurry.png";
import early from "../../assets/samples/early-blight.png";
import healthy from "../../assets/samples/healthy.png";
import late from "../../assets/samples/late-blight.png";
import type { MockScenario } from "../../services/mockPredictionService";

export type SampleImage = {
  id: string; title: string; subtitle: string; url: string; scenario: MockScenario;
};

export const samples: SampleImage[] = [
  { id: "dom-vong", title: "Đốm vòng", subtitle: "Early Blight", url: early, scenario: "disease" },
  { id: "moc-suong", title: "Mốc sương", subtitle: "Late Blight", url: late, scenario: "lateBlight" },
  { id: "la-khoe", title: "Lá khỏe mạnh", subtitle: "Healthy Leaf", url: healthy, scenario: "healthy" },
  { id: "anh-mo", title: "Ảnh mờ", subtitle: "Ví dụ ảnh thiếu nét", url: blurry, scenario: "lowConfidence" },
];

export async function loadSample(sample: SampleImage, signal: AbortSignal): Promise<File> {
  const response = await fetch(sample.url, { signal });
  if (!response.ok) throw new Error("Sample image unavailable");
  const blob = await response.blob();
  signal.throwIfAborted();
  return new File([blob], `mau-${sample.id}.png`, { type: "image/png" });
}
