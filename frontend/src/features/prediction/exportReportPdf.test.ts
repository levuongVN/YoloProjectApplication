import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PredictionResult } from "../../types/prediction";
import { officialModel } from "../model/officialModel";
import { exportReportPdf } from "./exportReportPdf";

const text = vi.hoisted(() => [] as string[]);

vi.mock("jspdf", () => ({
  jsPDF: class {
    splitTextToSize(message: string) { return [message]; }
    text(message: string) { text.push(message); return this; }
    output() { return new Blob(); }
    getNumberOfPages() { return 1; }
    addFileToVFS() { return this; }
    addFont() { return this; }
    addImage() { return this; }
    setFont() { return this; }
    setFontSize() { return this; }
    setTextColor() { return this; }
    setProperties() { return this; }
    setFillColor() { return this; }
    roundedRect() { return this; }
    path() { return this; }
    fill() { return this; }
    setDrawColor() { return this; }
    line() { return this; }
    setPage() { return this; }
  },
}));

vi.mock("./renderExportImage", () => ({
  renderExportImages: async () => {
    const jpeg = { arrayBuffer: async () => new ArrayBuffer(0) };
    return { width: 640, height: 640, plain: jpeg, annotated: jpeg };
  },
}));

const candidateDisease = {
  displayNameVi: "Ứng viên chưa xác nhận", displayNameEn: "Unconfirmed", description: "",
  symptoms: [], causes: [], treatment: ["Hướng xử lý của ứng viên"], prevention: [], referenceSources: [],
};
const base: PredictionResult = {
  id: null, mode: "model", model: officialModel,
  prediction: { className: "early_blight", confidence: 0.45, isLowConfidence: true },
  topPredictions: [], inferenceTimeMs: 40, disease: candidateDisease, detections: [],
};

async function report(result: PredictionResult) {
  await exportReportPdf(new Blob(), result, { catalog: [], signal: new AbortController().signal });
  return text.join("\n");
}

describe("nội dung báo cáo PDF", () => {
  beforeEach(() => {
    text.length = 0;
    vi.stubGlobal("fetch", async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(0) }));
  });
  afterEach(() => vi.unstubAllGlobals());

  it("loại ứng viên low confidence khỏi kết quả chính và phần xử lý, giữ các vùng hợp lệ", async () => {
    const pdf = await report({ ...base, detections: [
      { classId: 1, className: "healthy", displayNameVi: "Lá khỏe", confidence: 0.9, box: [0, 0, 0.4, 0.4] },
      { classId: 2, className: "late_blight", displayNameVi: "Bệnh mốc sương", confidence: 0.8, box: [0.2, 0.2, 0.8, 0.8] },
    ] });
    expect(pdf).toContain("Kết quả chính · Chưa đủ cơ sở nhận diện");
    expect(pdf).toContain("Hướng dẫn chụp lại");
    expect(pdf).toContain("Vùng 1 · Lá khỏe");
    expect(pdf).toContain("Vùng 2 · Bệnh mốc sương");
    expect(pdf).not.toContain(candidateDisease.displayNameVi);
    expect(pdf).not.toContain(candidateDisease.treatment[0]);
    expect(pdf).not.toContain("Confidence của kết quả chính");
  });

  it("giữ kiến thức và confidence của kết quả đủ điều kiện", async () => {
    const pdf = await report({ ...base, prediction: { ...base.prediction!, confidence: 0.9, isLowConfidence: false } });
    expect(pdf).toContain(`Kết quả chính · ${candidateDisease.displayNameVi}`);
    expect(pdf).toContain("Confidence của kết quả chính");
    expect(pdf).toContain(candidateDisease.treatment[0]);
  });

  it("không thêm phạm vi YOLO26-M cho mock hoặc phiên bản khác", async () => {
    for (const result of [
      { ...base, mode: "mock" as const },
      { ...base, model: { ...officialModel, version: "older" } },
    ]) {
      text.length = 0;
      expect(await report(result)).not.toContain("Nguồn phạm vi");
    }
  });
});
