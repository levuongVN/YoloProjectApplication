import { AlertTriangle, Camera, Check, FileImage, LoaderCircle, LockKeyhole, RefreshCw, ScanLine, Trash2, Upload } from "lucide-react";
import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "../components/ui/Button";
import { LocalImage, type ImageDimensions } from "../components/ui/LocalImage";
import { env } from "../config/env";
import { useAuth } from "../features/auth/authContext";
import { assessImageQuality, imageQualityThresholds, type ImageQualityIssue } from "../features/prediction/imageQuality";
import { ImageQualityNotice } from "../features/prediction/ImageQualityNotice";
import { maxImagePixels, prepareImageUpload, supportedImageTypes } from "../features/prediction/prepareImageUpload";
import { loadSample, type SampleImage } from "../features/prediction/sampleImages";
import { SamplePicker } from "../features/prediction/SamplePicker";
import { officialModel, scopeSummary } from "../features/model/officialModel";
import { usePrediction } from "../hooks/usePrediction";
import { usePredictionHealth } from "../hooks/usePredictionHealth";
import { formatFileSize } from "../lib/utils";
import { mockScenarios, type MockScenario } from "../services/mockPredictionService";
import type { PredictionSession } from "../types/prediction";

const isMock = env.mode === "mock";
const photoTips = ["Đưa lá vào giữa khung hình.", "Chụp dưới ánh sáng đều.", "Giữ chắc tay và chọn nền đơn giản."];
const qualityThresholds = imageQualityThresholds(import.meta.env);

export function DetectPage({ onComplete }: { onComplete: (session: PredictionSession) => void }) {
  const navigate = useNavigate();
  const { session: account } = useAuth();
  const input = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const selectionRequest = useRef<AbortController | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [dimensions, setDimensions] = useState<ImageDimensions>();
  const [sampleId, setSampleId] = useState<string>();
  const [scenario, setScenario] = useState<MockScenario>("disease");
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [preparing, setPreparing] = useState<"sample" | "upload" | null>(null);
  const [imageQualityIssues, setImageQualityIssues] = useState<ImageQualityIssue[]>([]);
  const [resized, setResized] = useState(false);
  const mutation = usePrediction();
  const health = usePredictionHealth().data;
  const model = health?.modelReady && health.modelLoaded ? health.model : null;

  useEffect(() => () => { selectionRequest.current?.abort(); }, []);

  const choose = async (source: { file: File } | { sample: SampleImage }) => {
    if (mutation.isPending) return;
    selectionRequest.current?.abort();
    const request = new AbortController();
    selectionRequest.current = request;
    const sample = "sample" in source ? source.sample : undefined;
    setPreparing(sample ? "sample" : "upload");
    setError(null);
    try {
      const original = "file" in source ? source.file : await loadSample(source.sample, request.signal);
      const prepared = await prepareImageUpload(original, env.maxUploadMb, request.signal);
      request.signal.throwIfAborted();
      setSampleId(sample?.id);
      setDimensions(undefined);
      setImageQualityIssues([]);
      setResized(prepared.resized);
      setScenario((isMock && sample?.scenario) || "disease");
      setFile(prepared.file);
    } catch (issue) {
      if (!request.signal.aborted) setError(sample ? "Không tải được ảnh mẫu. Vui lòng thử lại hoặc chọn ảnh từ thiết bị."
        : issue instanceof Error ? issue.message : "Không thể chuẩn bị ảnh. Vui lòng chọn ảnh khác.");
    } finally {
      if (!request.signal.aborted) setPreparing(null);
    }
  };

  const onInput = (event: ChangeEvent<HTMLInputElement>) => {
    const next = event.currentTarget.files?.[0];
    if (next) void choose({ file: next });
    event.currentTarget.value = "";
  };

  const drop = (event: DragEvent) => {
    event.preventDefault();
    setDragging(false);
    const next = event.dataTransfer.files[0];
    if (next) void choose({ file: next });
  };

  const remove = () => {
    selectionRequest.current?.abort();
    setFile(null);
    setDimensions(undefined);
    setSampleId(undefined);
    setError(null);
    setPreparing(null);
    setImageQualityIssues([]);
    setResized(false);
  };

  const inspectPreview = (size: ImageDimensions, image: HTMLImageElement) => {
    if (size.width * size.height > maxImagePixels) {
      remove();
      setError("Ảnh vượt quá giới hạn 20 megapixel. Hãy chọn ảnh nhỏ hơn.");
      return;
    }
    try {
      setImageQualityIssues(assessImageQuality(image, qualityThresholds).issues);
    } catch {
      // A browser can restrict canvas readback. The decoded dimensions are still available.
      setImageQualityIssues(Math.min(size.width, size.height) < qualityThresholds.minShortEdge ? ["resolution"] : []);
    }
    setDimensions(size);
  };

  const submit = () => {
    if (!file || !dimensions || preparing || mutation.isPending) return;
    setError(null);
    const intent = env.mode === "api" ? crypto.randomUUID() : undefined;
    mutation.mutate({ file, scenario, intent }, {
      onSuccess(result) {
        onComplete({ file, dimensions, result, intent, owner: account?.user.id, imageQualityIssues });
        navigate("/ket-qua");
        if (result.prediction && !result.prediction.isLowConfidence) toast.success("Báo cáo đã sẵn sàng.");
      },
      onError(issue) {
        setError(issue instanceof Error ? issue.message : "Không thể xử lý ảnh. Vui lòng thử lại.");
      },
    });
  };

  return (
    <div className="workbench space-y-6 py-8 sm:py-10">
      {(isMock || health?.predictionMode === "mock") && <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950"><AlertTriangle className="mt-0.5 size-5 shrink-0 text-amber-700" aria-hidden="true" /><p><strong>Chế độ mô phỏng – chưa sử dụng AI thật.</strong> Kết quả dùng để kiểm thử quy trình nhận diện.</p></div>}
      {model && <p className="flex items-center gap-2 text-sm text-forest"><ScanLine className="size-4" aria-hidden="true" />{model.name} · Phát hiện vùng trên ảnh qua ONNX Runtime</p>}
      <header>
        <h1 className="page-title">Nhận diện bệnh trên lá cà chua</h1>
        <p className="mt-2 leading-7 text-secondary">Tải ảnh chụp rõ nét một chiếc lá hoặc chọn ảnh mẫu bên dưới để thử.</p>
      </header>

      <aside className="rounded-xl border border-green-200 bg-mist px-4 py-3 text-sm leading-6 text-secondary" aria-label="Phạm vi nhận diện">
        <p><strong className="text-forest">{officialModel.name} hiện hỗ trợ {scopeSummary} trên lá cà chua.</strong>{" "}
          <Link to="/ve-mo-hinh" className="font-semibold text-forest underline">Xem danh sách đầy đủ</Link></p>
        <p className="mt-1">Dùng ảnh lá cà chua. Phạm vi giới hạn ở các lớp đã công bố trên cây cà chua. Kết quả chỉ dùng để hỗ trợ quan sát và tra cứu.</p>
      </aside>

      <section aria-label="Ảnh dùng để nhận diện" className="panel space-y-5 p-4 sm:p-6">
        <input ref={input} type="file" aria-label="Ảnh từ thiết bị" accept={supportedImageTypes.join(",")} hidden onChange={onInput} />
        <input ref={camera} type="file" aria-label="Ảnh từ camera" accept="image/*" capture="environment" hidden onChange={onInput} />

        {!file ? (
          <div className={`rounded-xl border-2 border-dashed px-4 py-6 text-center transition-[background-color,border-color,box-shadow] sm:py-9 ${dragging ? "border-forest bg-green-100 ring-4 ring-green-600/10" : "border-green-300 bg-mist/45 hover:border-green-500"}`}
            onDragOver={(event) => { event.preventDefault(); if (event.dataTransfer.types.includes("Files")) setDragging(true); }}
            onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false); }}
            onDrop={drop}>
            <span className="mx-auto mb-4 grid size-12 place-items-center rounded-xl border border-line bg-white text-forest shadow-sm"><Upload aria-hidden="true" /></span>
            <h2 className="font-bold">{dragging ? "Thả ảnh để tải lên" : "Kéo thả ảnh lá cà chua vào đây"}</h2>
            <p className="mt-2 text-sm text-muted">JPEG, PNG, WebP · tối đa {env.maxUploadMb} MB</p>
            <div className="mt-5 flex flex-col justify-center gap-3 sm:flex-row">
              <Button type="button" onClick={() => input.current?.click()}><FileImage />Chọn từ thiết bị</Button>
              <Button type="button" variant="secondary" onClick={() => camera.current?.click()}><Camera />Chụp ảnh</Button>
            </div>
          </div>
        ) : (
          <div key={`${file.name}-${file.lastModified}`} className="preview-enter grid items-center gap-4 md:grid-cols-2">
            <div className="aspect-[16/10] overflow-hidden rounded-xl border border-line bg-paper">
              <LocalImage file={file} alt="Ảnh lá cà chua đã chọn" onDimensions={inspectPreview}
                onInvalid={() => { remove(); setError("Không thể đọc nội dung tệp ảnh. Vui lòng chọn ảnh khác."); }} />
            </div>
            <div className="min-w-0 space-y-3">
              <p className="flex items-center gap-1.5 text-sm font-semibold text-forest">
                {dimensions ? <><Check className="size-4" aria-hidden="true" />Ảnh sẵn sàng phân tích</> : "Đang đọc ảnh…"}
              </p>
              <p className="break-all font-bold">{file.name}</p>
              <dl className="grid grid-cols-2 gap-2 text-sm">
                <div className="rounded-lg border border-line bg-paper p-2.5"><dt className="text-muted">Dung lượng</dt><dd className="mt-0.5 font-semibold">{formatFileSize(file.size)}</dd></div>
                <div className="rounded-lg border border-line bg-paper p-2.5"><dt className="text-muted">Kích thước</dt><dd className="mt-0.5 font-semibold">{dimensions ? `${dimensions.width} × ${dimensions.height} px` : "Đang đọc…"}</dd></div>
              </dl>
              {sampleId && <p className="text-sm text-muted">{sampleId === "anh-mo" ? "Ảnh mẫu đã làm mờ" : "Ảnh chụp tham khảo"}</p>}
              {resized && <p className="text-sm text-secondary">Đã tối ưu JPEG trên thiết bị. Ảnh xem trước là ảnh sẽ được phân tích và lưu nếu bạn đồng ý.</p>}
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="secondary" disabled={mutation.isPending} onClick={() => input.current?.click()}><RefreshCw />Đổi ảnh</Button>
                <Button type="button" variant="danger" disabled={mutation.isPending} onClick={remove}><Trash2 />Xóa ảnh</Button>
              </div>
            </div>
          </div>
        )}

        {preparing && <p role="status" className="text-sm text-secondary">{preparing === "sample" ? "Đang tải ảnh mẫu…" : "Đang chuẩn bị ảnh…"}</p>}
        <ImageQualityNotice issues={imageQualityIssues} beforePrediction />
        {error && <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-800"><AlertTriangle className="size-4 shrink-0" aria-hidden="true" />{error}</div>}
        {mutation.isPending && (
          <div role="status" className="space-y-3 rounded-xl border border-green-200 bg-mist p-4">
            <p className="flex items-center gap-2 text-sm font-semibold text-forest"><LoaderCircle className="size-4 animate-spin" aria-hidden="true" />{isMock ? "Đang mô phỏng phân tích ảnh…" : "Đang chờ phản hồi từ API…"}</p>
            <div className="h-1.5 overflow-hidden rounded-full bg-green-200" aria-hidden="true"><div className="scan-track h-full w-1/3 rounded-full bg-leaf" /></div>
          </div>
        )}
        <div className="flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:items-end sm:justify-between">
          {isMock && import.meta.env.DEV && (
            <label className="flex max-w-full flex-col gap-1.5 text-sm font-semibold text-secondary">
              Kịch bản mô phỏng
              <select className="h-11 rounded-lg border border-line bg-white px-3" value={scenario} disabled={mutation.isPending}
                onChange={(event) => {
                  const value = event.target.value;
                  if (Object.hasOwn(mockScenarios, value)) { setScenario(value as MockScenario); setError(null); }
                }}>
                {Object.entries(mockScenarios).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
          )}
          <Button type="button" className="sm:ml-auto" disabled={!dimensions || !!preparing || mutation.isPending} onClick={submit}><ScanLine />Bắt đầu nhận diện</Button>
        </div>
      </section>

      <SamplePicker simulated={isMock} selected={sampleId} disabled={mutation.isPending} onSelect={(sample) => void choose({ sample })} />

      <aside className="grid gap-3 sm:grid-cols-2">
        <div className="panel p-4"><h2 className="font-bold">Chụp ảnh rõ hơn</h2><ul className="mt-2 space-y-1.5 text-sm text-secondary">{photoTips.map((tip) => <li key={tip} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-forest" aria-hidden="true" />{tip}</li>)}</ul></div>
        <div className="panel p-4"><h2 className="flex items-center gap-2 font-bold"><LockKeyhole className="size-4 text-forest" aria-hidden="true" />Quyền riêng tư</h2><p className="mt-2 text-sm leading-6 text-secondary">{isMock ? "Ảnh ở trong bộ nhớ của trang khi chạy mô phỏng." : "Ảnh được gửi đến API để phân tích với tùy chọn lưu kết quả tắt."}</p></div>
      </aside>
    </div>
  );
}
