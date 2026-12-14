export const supportedImageTypes = ["image/jpeg", "image/png", "image/webp"] as const;
export const maxImagePixels = 20_000_000;
const maxOriginalPixels = 32_000_000;
const maxOriginalBytes = 24 * 1024 ** 2;
const maxOutputEdge = 2560;

export function jpegDimensions(bytes: Uint8Array) {
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return;
  const header = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let index = 2;
  while (index < bytes.length && bytes[index] === 0xff) {
    while (bytes[index] === 0xff) index++;
    const marker = bytes[index++];
    if (marker === 0xda || marker === 0xd9 || index + 2 > bytes.length) return;
    const length = header.getUint16(index);
    if (length < 2 || index + length > bytes.length) return;
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker) && length >= 8) {
      return { width: header.getUint16(index + 5), height: header.getUint16(index + 3) };
    }
    index += length;
  }
}

const encode = (canvas: HTMLCanvasElement, quality: number) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));

export async function prepareImageUpload(file: File, maxUploadMb: number, signal: AbortSignal) {
  const limit = maxUploadMb * 1024 ** 2;
  const sizeError = `Ảnh vượt quá giới hạn ${maxUploadMb} MB. Hãy chọn ảnh nhỏ hơn hoặc chuyển sang JPEG.`;
  if (/heic|heif/i.test(file.type) || /\.(heic|heif)$/i.test(file.name)) {
    throw new Error("Ảnh HEIC/HEIF chưa được hỗ trợ. Hãy chọn JPEG hoặc xuất ảnh từ điện thoại dưới dạng JPEG.");
  }
  if (file.type && !supportedImageTypes.some((type) => type === file.type)) {
    throw new Error("Chỉ hỗ trợ ảnh JPEG, PNG hoặc WebP.");
  }
  if (!file.size) throw new Error("Tệp ảnh đang trống.");
  if (file.size > maxOriginalBytes || (file.size > limit && file.type && file.type !== "image/jpeg")) {
    throw new Error(sizeError);
  }

  const bytes = new Uint8Array(await file.slice(0, 512 * 1024).arrayBuffer());
  signal.throwIfAborted();
  const jpeg = bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  const png = [137, 80, 78, 71, 13, 10, 26, 10].every((byte, i) => bytes[i] === byte);
  const webp = [82, 73, 70, 70].every((byte, i) => bytes[i] === byte) &&
    [87, 69, 66, 80].every((byte, i) => bytes[i + 8] === byte);
  const type = jpeg ? "image/jpeg" : png ? "image/png" : webp ? "image/webp" : undefined;
  if (!type || (file.type && file.type !== type)) {
    throw new Error("Nội dung tệp không khớp với ảnh JPEG, PNG hoặc WebP hợp lệ.");
  }

  const dimensions = jpeg ? jpegDimensions(bytes) : undefined;
  const pixels = dimensions ? dimensions.width * dimensions.height : 0;
  if (pixels > maxOriginalPixels) throw new Error("Ảnh có quá nhiều điểm ảnh để xử lý trên thiết bị. Hãy chọn ảnh nhỏ hơn.");
  if (file.size <= limit && pixels <= maxImagePixels) return { file, resized: false };
  if (!dimensions || !pixels || typeof createImageBitmap !== "function") throw new Error(sizeError);

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error("Không thể đọc ảnh JPEG để thu nhỏ. Vui lòng chọn ảnh khác.");
  }
  try {
    signal.throwIfAborted();
    const scale = Math.min(1, maxOutputEdge / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error(sizeError);
    context.imageSmoothingQuality = "high";
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    let output = await encode(canvas, 0.92);
    if (output && output.size > limit) output = await encode(canvas, 0.84);
    signal.throwIfAborted();
    if (!output || !output.size || output.size > limit || output.type !== "image/jpeg") throw new Error(sizeError);
    return { file: new File([output], file.name.replace(/(?:\.[^.]+)?$/, ".jpg"), {
      type: output.type, lastModified: file.lastModified,
    }), resized: true };
  } finally {
    bitmap.close();
  }
}
