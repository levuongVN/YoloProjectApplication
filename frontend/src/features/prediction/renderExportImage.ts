import { maxImagePixels } from "./prepareImageUpload";
import { formatPercent } from "../../lib/utils";
import type { Detection } from "../../types/prediction";

export async function renderExportImages(source: Blob, detections: Detection[], options: {
  expected?: { width: number; height: number }; maxEdge?: number; includePlain?: boolean; showLabels?: boolean;
} = {}) {
  const image = await createImageBitmap(source, { imageOrientation: "from-image" });
  try {
    if (image.width * image.height > maxImagePixels) throw new Error("Ảnh vượt giới hạn xuất.");
    if (options.expected && (image.width !== options.expected.width || image.height !== options.expected.height)) {
      throw new Error("Kích thước ảnh không khớp kết quả nhận diện.");
    }
    const scale = Math.min(1, (options.maxEdge ?? Infinity) / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Thiết bị không thể xuất ảnh.");
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    const jpeg = () => new Promise<Blob>((resolve, reject) => canvas.toBlob(
      (blob) => blob ? resolve(blob) : reject(new Error("Không thể mã hóa ảnh xuất.")), "image/jpeg", .93));
    const plain = options.includePlain ? await jpeg() : undefined;
    drawBoxes(ctx, canvas.width, canvas.height, detections, options.showLabels ?? true);
    return { plain, annotated: await jpeg(), width: canvas.width, height: canvas.height };
  } finally {
    image.close();
  }
}

function drawBoxes(ctx: CanvasRenderingContext2D, width: number, height: number, boxes: Detection[], showLabels: boolean) {
  const scale = Math.max(1, Math.min(width, height) / 280);
  const font = Math.min(height, Math.max(11, Math.round(scale * 12)));
  ctx.font = `600 ${font}px "Be Vietnam Pro", sans-serif`;
  ctx.textBaseline = "middle";
  ctx.lineWidth = Math.max(1, scale * 2);
  const inset = ctx.lineWidth / 2;
  const labelHeight = Math.min(height, font + 6 * scale);
  const padding = 4 * scale;
  const coordinates = boxes.map(({ box: [x1, y1, x2, y2] }) => ({
    x: Math.min(width - inset, Math.max(inset, x1 * width)),
    y: Math.min(height - inset, Math.max(inset, y1 * height)),
    right: Math.max(inset, Math.min(width - inset, x2 * width)),
    bottom: Math.max(inset, Math.min(height - inset, y2 * height)),
  }));
  const color = (box: Detection) => box.className === "healthy" ? "#166534" : "#92400e";
  for (const [i, box] of boxes.entries()) {
    const rect = coordinates[i];
    ctx.strokeStyle = color(box);
    ctx.strokeRect(rect.x, rect.y, Math.max(0, rect.right - rect.x), Math.max(0, rect.bottom - rect.y));
  }
  if (!showLabels) return;
  const labels: { x: number; y: number; width: number }[] = [];
  const placement = (anchorX: number, anchorY: number, length: number) => {
    const x = Math.max(0, Math.min(anchorX, width - length));
    const top = Math.max(0, Math.min(anchorY, height - labelHeight));
    const fits = (y: number) => y >= 0 && y <= height - labelHeight && !labels.some((label) =>
      x < label.x + label.width && x + length > label.x && Math.abs(y - label.y) < labelHeight);
    if (fits(top)) return { x, y: top, width: length };
    for (let offset = labelHeight; offset <= height; offset += labelHeight + 1) {
      if (fits(top - offset)) return { x, y: top - offset, width: length };
      if (fits(top + offset)) return { x, y: top + offset, width: length };
    }
    return undefined;
  };
  for (const [i, box] of boxes.entries()) {
    const rect = coordinates[i];
    let caption = `${i + 1}. ${box.displayNameVi ?? box.className} ${formatPercent(box.confidence)}`;
    const position = (text: string) => placement(rect.x, rect.y - labelHeight,
      Math.min(width, ctx.measureText(text).width + 2 * padding));
    let label = position(caption);
    if (!label) {
      caption = `${i + 1}. ${formatPercent(box.confidence)}`;
      label = position(caption);
    }
    if (!label) continue;
    labels.push(label);
    const { x, y, width: length } = label;
    ctx.fillStyle = color(box);
    ctx.fillRect(x, y, length, labelHeight);
    ctx.fillStyle = "white";
    if (length > 2 * padding) ctx.fillText(caption, x + padding, y + labelHeight / 2, length - 2 * padding);
  }
}
