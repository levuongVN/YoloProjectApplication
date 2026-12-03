import { Clock3, SlidersHorizontal, ZoomIn, ZoomOut } from "lucide-react";
import { useState } from "react";
import { Button } from "../../components/ui/Button";
import { LocalImage, type ImageDimensions } from "../../components/ui/LocalImage";
import { formatFileSize } from "../../lib/utils";
import type { PredictionSession } from "../../types/prediction";

export function ResultImageViewer({ file, dimensions, result }: PredictionSession) {
  const [zoom, setZoom] = useState(100);
  const [measured, setMeasured] = useState<ImageDimensions | undefined>(dimensions);
  return (
    <div className="min-w-0 space-y-4">
      <section className="panel overflow-hidden" aria-label="Ảnh nhận diện">
        <div className="relative aspect-[16/11] overflow-hidden bg-paper">
          <div className="size-full transition-transform duration-200" style={{ transform: `scale(${zoom / 100})` }}>
            <LocalImage file={file} alt="Lá cà chua được phân tích" onDimensions={setMeasured} />
          </div>
          <div className="absolute right-2 bottom-2 flex items-center gap-1 rounded-lg border border-line bg-white p-1 shadow-sm" role="group" aria-label="Thu phóng ảnh">
            <Button type="button" variant="ghost" size="icon" aria-label="Phóng to ảnh" disabled={zoom >= 250} onClick={() => setZoom((current) => current + 25)}><ZoomIn /></Button>
            <Button type="button" variant="ghost" size="icon" aria-label="Thu nhỏ ảnh" disabled={zoom <= 100} onClick={() => setZoom((current) => current - 25)}><ZoomOut /></Button>
            <Button type="button" variant="ghost" aria-label="Đặt lại tỉ lệ ảnh" onClick={() => setZoom(100)}><span aria-live="polite">{zoom}%</span></Button>
          </div>
        </div>
        <div className="border-t border-line px-4 py-3">
          <p className="break-all text-sm font-semibold">{file.name}</p>
          <p className="mt-1 text-sm text-muted">{formatFileSize(file.size)}{measured && ` · ${measured.width} × ${measured.height} px`}</p>
        </div>
      </section>
      <section className="panel p-4">
        <h2 className="flex items-center gap-2 text-sm font-bold"><SlidersHorizontal className="size-4 text-forest" aria-hidden="true" />Thông số phân tích</h2>
        <dl className="mt-3 grid gap-2.5 sm:grid-cols-2">
          <div className="rounded-lg border border-line bg-paper p-3">
            <dt className="flex items-center gap-1.5 text-sm text-muted"><Clock3 className="size-4" aria-hidden="true" />{result.mode === "mock" ? "Thời gian mẫu" : "Thời gian inference"}</dt>
            <dd className="mt-1 text-sm font-bold">{result.inferenceTimeMs} ms</dd>
          </div>
          <div className="min-w-0 rounded-lg border border-line bg-paper p-3">
            <dt className="text-sm text-muted">Model</dt>
            <dd className="mt-1 break-words text-sm font-bold">{result.model.name}</dd>
            <dd className="mt-0.5 break-words text-xs text-muted">{result.model.version} · {result.model.taskType === "classification" ? "Phân loại" : "Phát hiện"}</dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
