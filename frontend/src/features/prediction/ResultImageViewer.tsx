import { Clock3, Maximize2, ScanLine, SlidersHorizontal, ZoomIn, ZoomOut } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { Dialog } from "radix-ui";
import { DialogFrame } from "../../components/ui/DialogFrame";
import { Button } from "../../components/ui/Button";
import { LocalImage, type ImageDimensions } from "../../components/ui/LocalImage";
import { formatFileSize } from "../../lib/utils";
import type { Detection, PredictionResult, PredictionSession } from "../../types/prediction";
import { PrivateImage } from "./PrivateImage";
import { DetectionOverlay } from "./DetectionRegions";

export type ResultImageSource = Pick<PredictionSession, "file" | "dimensions"> | { id: string };

type ViewerProps = { source: ResultImageSource;
  zoom: number;
  onZoomChange: (zoom: number) => void;
  detections: Detection[];
  selected: number | null;
  onSelect: (index: number) => void;
  dimensions?: ImageDimensions;
  boxesVisible: boolean;
  onBoxesVisibilityChange: (visible: boolean) => void;
  classFilter: string | null;
};

function ImageViewport({ source, zoom, detections, selected, onSelect, dimensions, boxesVisible, classFilter, expanded, onDimensions }: ViewerProps & {
  expanded?: boolean;
  onDimensions?: (value: ImageDimensions) => void;
}) {
  const [measured, setMeasured] = useState<ImageDimensions>();
  function measure(value: ImageDimensions) {
    setMeasured(value);
    onDimensions?.(value);
  }
  const viewport = useRef<HTMLDivElement>(null);
  const size = dimensions ?? measured ?? ("file" in source ? source.dimensions : undefined);
  const aligned = !!measured && !!size && measured.width === size.width && measured.height === size.height;
  const imageWidth = size?.width;
  const imageHeight = size?.height;
  const box = selected === null ? undefined : detections[selected]?.box;
  useLayoutEffect(() => {
    const frame = viewport.current;
    if (!frame) return;
    const center = () => {
      const { clientWidth, clientHeight, scrollWidth, scrollHeight } = frame;
      const scale = imageWidth && imageHeight ? Math.min(scrollWidth / imageWidth, scrollHeight / imageHeight) : 0;
      const x = box ? (box[0] + box[2]) / 2 - .5 : 0;
      const y = box ? (box[1] + box[3]) / 2 - .5 : 0;
      frame.scrollTo((scrollWidth - clientWidth) / 2 + x * scale * (imageWidth ?? 0),
        (scrollHeight - clientHeight) / 2 + y * scale * (imageHeight ?? 0));
    };
    center();
    const observer = new ResizeObserver(center);
    observer.observe(frame);
    return () => observer.disconnect();
  }, [box, imageWidth, imageHeight, zoom]);
  return <>
    <div className={expanded ? "relative h-[min(58dvh,680px)] overflow-hidden bg-paper" : "relative aspect-[16/11] overflow-hidden bg-paper"}>
      <div ref={viewport} role="group"
        className={`absolute inset-0 [scrollbar-width:none] ${zoom > 100 ? "overflow-auto overscroll-contain" : "overflow-hidden"}`}
        tabIndex={zoom > 100 ? 0 : undefined} aria-label="Vùng ảnh có thể cuộn khi phóng to">
        <div className="relative" style={{ width: `${zoom}%`, height: `${zoom}%` }}>
          {"file" in source
            ? <LocalImage file={source.file} alt="Lá cà chua được phân tích" onDimensions={measure} />
            : <PrivateImage id={source.id} alt="Lá cà chua được phân tích" className="size-full object-contain" onDimensions={measure} />}
          {boxesVisible && aligned && detections.length > 0 &&
            <DetectionOverlay detections={detections} dimensions={size} selected={selected} onSelect={onSelect} classFilter={classFilter} />}
        </div>
      </div>
    </div>
    {measured && !aligned && detections.length > 0 && <p role="status" className="px-4 py-2 text-sm text-alert">Kích thước ảnh khác kết quả đã phân tích. Khung phát hiện đang được ẩn.</p>}
  </>;
}

export function ResultImageViewer(props: ViewerProps) {
  const { source, zoom, onZoomChange, detections, boxesVisible, onBoxesVisibilityChange, dimensions } = props;
  const [measured, setMeasured] = useState<ImageDimensions>();
  const [expanded, setExpanded] = useState(false);
  const expandTrigger = useRef<HTMLButtonElement>(null);
  const size = dimensions ?? measured ?? ("file" in source ? source.dimensions : undefined);
  const toolbar = (open?: boolean) => <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-white p-2" aria-label="Điều khiển ảnh" role="group">
    <div className="flex flex-wrap gap-1">
      {detections.length > 0 && <Button type="button" variant="secondary"
        aria-label="Hiện khung phát hiện" aria-pressed={boxesVisible} onClick={() => onBoxesVisibilityChange(!boxesVisible)}>
        <ScanLine />{boxesVisible ? "Ẩn khung" : "Hiện khung"}
      </Button>}
      {open && <Dialog.Trigger asChild><Button ref={expandTrigger} type="button" variant="ghost" size="icon" aria-label="Xem ảnh mở rộng"><Maximize2 /></Button></Dialog.Trigger>}
    </div>
    <div className="flex items-center gap-1" role="group" aria-label="Thu phóng ảnh">
      <Button type="button" variant="ghost" size="icon" aria-label="Phóng to ảnh" disabled={zoom >= 250} onClick={() => onZoomChange(zoom + 25)}><ZoomIn /></Button>
      <Button type="button" variant="ghost" size="icon" aria-label="Thu nhỏ ảnh" disabled={zoom <= 100} onClick={() => onZoomChange(zoom - 25)}><ZoomOut /></Button>
      <Button type="button" variant="ghost" aria-label="Đặt lại tỉ lệ ảnh" onClick={() => onZoomChange(100)}><span aria-live="polite">{zoom}%</span></Button>
    </div>
  </div>;
  return <section className="panel min-w-0 overflow-hidden" aria-label="Ảnh nhận diện">
    <Dialog.Root open={expanded} onOpenChange={(open) => {
      setExpanded(open);
      if (!open) requestAnimationFrame(() => expandTrigger.current?.focus({ preventScroll: true }));
    }}>
      {toolbar(true)}
      <ImageViewport {...props} onDimensions={setMeasured} />
      <DialogFrame title="Ảnh nhận diện mở rộng" description="Dùng thanh điều khiển để phóng to. Cuộn vùng ảnh để xem phần ngoài khung." wide
        onCloseAutoFocus={(event) => { event.preventDefault(); expandTrigger.current?.focus({ preventScroll: true }); }}>
        {toolbar(false)}
        <ImageViewport {...props} expanded />
      </DialogFrame>
    </Dialog.Root>
    <div className="border-t border-line px-4 py-3">
      <p className="break-all text-sm font-semibold">{"file" in source ? source.file.name : "Ảnh đã lưu"}</p>
      <p className="mt-1 text-sm text-muted">{("file" in source) && formatFileSize(source.file.size)}
        {size && `${"file" in source ? " · " : ""}${size.width} × ${size.height} px`}</p>
    </div>
  </section>;
}

export function ResultMetadata({ result }: { result: PredictionResult }) {
  return (
      <section className="panel min-w-0 p-4">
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
        {result.prediction && <p className="mt-3 wrap-anywhere text-xs text-muted">Mã lớp <code>{result.prediction.className}</code></p>}
      </section>
  );
}
