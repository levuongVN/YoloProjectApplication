import { jsPDF } from "jspdf";
import fontUrl from "../../assets/report/BeVietnamPro-Regular.ttf?url";
import { formatPercent } from "../../lib/utils";
import type { PredictionResult } from "../../types/prediction";
import type { CatalogDisease } from "../disease-library/catalog";
import { interpretation, isOfficialModel, researchSources, scopeSummary } from "../model/officialModel";
import { renderExportImages } from "./renderExportImage";
import { isHealthyClass, lowConfidenceTitle, retryPhotoTips } from "./resultInterpretation";

export async function exportReportPdf(image: Blob, result: PredictionResult, options: {
  catalog: CatalogDisease[]; id?: string; savedAt?: string; signal: AbortSignal;
}) {
  const font = await fetch(fontUrl, { signal: options.signal });
  if (!font.ok) throw new Error("Không tải được phông chữ cho báo cáo.");
  const bytes = new Uint8Array(await font.arrayBuffer());
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  const detection = result.model.taskType === "detection";
  const official = isOfficialModel(result);
  const dense = result.detections.length > 40;
  const rendered = await renderExportImages(image, result.detections, {
    expected: result.imageWidth && result.imageHeight ? { width: result.imageWidth, height: result.imageHeight } : undefined,
    maxEdge: 1600, includePlain: true, showLabels: !dense,
  });
  options.signal.throwIfAborted();
  const pdf = new jsPDF({ unit: "mm", format: "a4", compress: true, putOnlyUsedFonts: true });
  pdf.addFileToVFS("Vietnam.ttf", btoa(binary));
  pdf.addFont("Vietnam.ttf", "Vietnam", "normal");
  pdf.setFont("Vietnam");
  pdf.setProperties({ title: "Báo cáo nhận diện bệnh lá cà chua", author: "TomatoCare AI" });
  let y = 29;
  const width = 178;
  const green = "#166534";
  const header = () => {
    pdf.setFillColor(green).roundedRect(16, 9, 10, 10, 2, 2, "F");
    pdf.setFillColor("#dcfce7").path([
      { op: "m", c: [18, 17] }, { op: "c", c: [18, 13, 20, 11, 24, 11] },
      { op: "c", c: [24, 15, 22, 17, 18, 17] }, { op: "h", c: [] },
    ]).fill();
    pdf.setDrawColor(green).line(18, 17, 22, 13);
    pdf.setTextColor(green).setFontSize(10).text("TomatoCare AI", 29, 16);
    pdf.setDrawColor("#d1e7d8").line(16, 23, 194, 23);
  };
  const reserve = (space: number) => {
    if (y + space <= 278) return;
    pdf.addPage();
    header();
    y = 29;
  };
  const text = (message: string, size = 10, color = "#183125") => {
    pdf.setFontSize(size);
    const lines = pdf.splitTextToSize(message.normalize("NFC"), width) as string[];
    const lineHeight = size * .4 + .5;
    for (const line of lines) {
      reserve(lineHeight);
      pdf.setFontSize(size).setTextColor(color).text(line, 16, y);
      y += lineHeight;
    }
    y += 1.3;
  };
  const section = (title: string) => {
    reserve(20);
    y += 3;
    text(title, 13, green);
  };

  header();
  text("Báo cáo nhận diện bệnh lá cà chua", 20, green);
  if (result.mode === "mock") text("Chế độ mô phỏng – chưa sử dụng AI thật", 11, "#92400e");
  if (options.id) text(`Mã kết quả đã lưu · ${options.id}`);
  if (options.savedAt) text(`Thời điểm lưu · ${new Date(options.savedAt).toLocaleString("vi-VN")}`);
  text(`Model · ${result.model.name} / ${result.model.version}`);
  text(`Thời gian suy luận · ${result.inferenceTimeMs} ms`);
  section("Kết quả trực quan");
  const leftLabel = "Ảnh dùng để nhận diện";
  const rightLabel = "Ảnh kèm khung phát hiện";
  const scale = Math.min(86 / rendered.width, 80 / rendered.height);
  const photoWidth = rendered.width * scale;
  const photoHeight = rendered.height * scale;
  reserve(photoHeight + 16);
  pdf.setFontSize(9).setTextColor(green).text(leftLabel, 16, y).text(rightLabel, 108, y);
  y += 4;
  pdf.addImage(new Uint8Array(await rendered.plain!.arrayBuffer()), "JPEG", 16, y, photoWidth, photoHeight);
  pdf.addImage(new Uint8Array(await rendered.annotated.arrayBuffer()), "JPEG", 108, y, photoWidth, photoHeight);
  y += photoHeight + 7;
  const classes = new Map<string, string>();
  for (const region of result.detections) classes.set(region.className, region.displayNameVi ?? region.className);
  const candidate = result.prediction;
  const main = candidate && !candidate.isLowConfidence ? candidate : null;
  if (main) {
    text(`Kết quả chính · ${result.disease?.displayNameVi ?? classes.get(main.className) ??
      result.topPredictions.find((item) => item.className === main.className)?.displayName ?? main.className}`);
    text(`Confidence của kết quả chính · ${formatPercent(main.confidence)}`);
  } else if (candidate) {
    text(`Kết quả chính · ${lowConfidenceTitle}`);
    text("Hướng dẫn chụp lại · " + retryPhotoTips.join(" "));
  } else {
    text(detection ? "Kết quả chính · Chưa phát hiện vùng phù hợp" : "Kết quả chính · Chưa có dự đoán phù hợp");
  }
  if (detection) text(`Số vùng phát hiện · ${result.detections.length}`);
  if (classes.size) text(`Lớp phát hiện · ${[...classes.values()].join(", ")}`);
  if (dense) text("Chi tiết khung bên dưới dùng tọa độ từ 0 đến 1, theo thứ tự trái, trên, phải, dưới.");
  result.detections.forEach((region, index) => {
    const bounds = dense ? ` · [${region.box.map((value) => value.toFixed(3)).join(", ")}]` : "";
    text(`Vùng ${index + 1} · ${classes.get(region.className)} · ${formatPercent(region.confidence)}${bounds}`);
  });

  const classKeys = new Set(classes.keys());
  if (main) classKeys.add(main.className);
  for (const className of classKeys) {
    const row = options.catalog.find((entry) => entry.className === className);
    const disease = row?.info ?? (main?.className === className ? result.disease : null);
    if (!disease) continue;
    section(disease.displayNameVi);
    for (const [label, values] of [
      ["Triệu chứng", disease.symptoms], ["Nguyên nhân", disease.causes], ["Điều kiện phát triển", row?.conditions ?? []],
      ["Xử lý", disease.treatment], ["Phòng ngừa", disease.prevention],
    ] as const) {
      if (values.length) text(`${label} · ${values.join(" • ")}`);
    }
    for (const reference of disease.referenceSources) text(`Nguồn · ${reference.title} (${reference.url})`, 8);
  }
  reserve(33);
  section("Giới hạn diễn giải");
  if (official) {
    text(`Phạm vi trên lá cà chua · ${scopeSummary}.`);
    text(`Nguồn phạm vi · Model Card (${researchSources.modelCard})`, 8);
  }
  text(result.mode === "mock" ? "Báo cáo minh họa dữ liệu mô phỏng." : "Kết quả AI mang tính hỗ trợ. Hãy đối chiếu với tình trạng thực tế của cây.");
  text(interpretation.confidence);
  if (result.detections.some((region) => isHealthyClass(region.className)) || (main && isHealthyClass(main.className))) {
    text(detection ? interpretation.healthy : "Ảnh có đặc điểm tương tự lớp Healthy. Kết quả này không khẳng định toàn bộ lá hoặc cây khỏe.");
  }
  if (detection) {
    if (!result.detections.length) text(`${interpretation.empty} Chưa thể đánh giá cây có khỏe hay không.`);
    text(interpretation.box);
  }
  const total = pdf.getNumberOfPages();
  for (let page = 1; page <= total; page++) {
    pdf.setPage(page).setDrawColor("#d1e7d8").line(16, 284, 194, 284);
    pdf.setFontSize(9).setTextColor(green).text("TomatoCare AI · Báo cáo tham khảo", 16, 290);
    pdf.text(`Trang ${page}/${total}`, 194, 290, { align: "right" });
  }
  return pdf.output("blob");
}
