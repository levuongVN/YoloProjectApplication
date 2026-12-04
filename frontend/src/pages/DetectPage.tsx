import { AlertTriangle, Camera, Check, FileImage, LoaderCircle, LockKeyhole, RefreshCw, ScanLine, Trash2, Upload } from "lucide-react";
import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "../components/ui/Button";
import { LocalImage, type ImageDimensions } from "../components/ui/LocalImage";
import { env } from "../config/env";
import { useAuth } from "../features/auth/authContext";
import { loadSample, type SampleImage } from "../features/prediction/sampleImages";
import { SamplePicker } from "../features/prediction/SamplePicker";
import { usePrediction } from "../hooks/usePrediction";
import { usePredictionHealth } from "../hooks/usePredictionHealth";
import { formatFileSize } from "../lib/utils";
import { mockScenarios, type MockScenario } from "../services/mockPredictionService";
import type { PredictionSession } from "../types/prediction";

const accepted = ["image/jpeg", "image/png", "image/webp"];
const isMock = env.mode === "mock";
const photoTips = ["Đưa lá vào giữa khung hình.", "Chụp dưới ánh sáng đều.", "Giữ chắc tay và chọn nền đơn giản."];

function validateFile(file: File) {
  if (!accepted.includes(file.type)) return "Chỉ hỗ trợ ảnh JPEG, PNG hoặc WebP.";
  if (!file.size) return "Tệp ảnh đang trống.";
  if (file.size > env.maxUploadMb * 1024 ** 2) return `Ảnh vượt quá giới hạn ${env.maxUploadMb} MB. Vui lòng chọn ảnh nhỏ hơn.`;
  return null;
}

export function DetectPage({ onComplete }: { onComplete: (session: PredictionSession) => void }) {
  const navigate = useNavigate();
  const { session: account } = useAuth();
  const input = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const sampleRequest = useRef<AbortController | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [dimensions, setDimensions] = useState<ImageDimensions>();
  const [sampleId, setSampleId] = useState<string>();
  const [scenario, setScenario] = useState<MockScenario>("disease");
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [sampleLoading, setSampleLoading] = useState(false);
  const mutation = usePrediction();
  const health = usePredictionHealth().data;
  const model = health?.modelReady && health.modelLoaded ? health.model : null;

  useEffect(() => () => { sampleRequest.current?.abort(); }, []);

  const choose = (next: File, sample?: SampleImage) => {
    const reason = validateFile(next);
    if (reason) { setError(reason); return; }
    setError(null);
    setSampleId(sample?.id);
    setDimensions(undefined);
    setScenario(sample && isMock ? sample.scenario : "disease");
    setFile(next);
  };

  const chooseUpload = (next?: File) => {
    if (!next || mutation.isPending) return;
    sampleRequest.current?.abort();
    setSampleLoading(false);
    choose(next);
  };

  const onInput = (event: ChangeEvent<HTMLInputElement>) => {
    chooseUpload(event.currentTarget.files?.[0]);
    event.currentTarget.value = "";
  };

  const drop = (event: DragEvent) => {
    event.preventDefault();
    setDragging(false);
    chooseUpload(event.dataTransfer.files[0]);
  };

  const chooseSample = async (sample: SampleImage) => {
    sampleRequest.current?.abort();
    const request = new AbortController();
    sampleRequest.current = request;
    setSampleLoading(true);
    setError(null);
    try {
      const image = await loadSample(sample, request.signal);
      choose(image, sample);
    } catch {
      if (!request.signal.aborted) setError("Không tải được ảnh mẫu. Vui lòng thử lại hoặc chọn ảnh từ thiết bị.");
    } finally {
      if (!request.signal.aborted) setSampleLoading(false);
    }
  };

  const remove = () => {
    sampleRequest.current?.abort();
    setFile(null);
    setDimensions(undefined);
    setSampleId(undefined);
    setError(null);
    setSampleLoading(false);
  };

  const submit = () => {
    if (!file || !dimensions || sampleLoading || mutation.isPending) return;
    setError(null);
    const intent = env.mode === "api" ? crypto.randomUUID() : undefined;
    mutation.mutate({ file, scenario, intent }, {
      onSuccess(result) {
        onComplete({ file, dimensions, result, intent, owner: account?.user.id });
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

      <section aria-label="Ảnh dùng để nhận diện" className="panel space-y-5 p-4 sm:p-6">
        <input ref={input} type="file" aria-label="Ảnh từ thiết bị" accept={accepted.join(",")} hidden onChange={onInput} />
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
              <LocalImage file={file} alt="Ảnh lá cà chua đã chọn" onDimensions={setDimensions}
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
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="secondary" disabled={mutation.isPending} onClick={() => input.current?.click()}><RefreshCw />Đổi ảnh</Button>
                <Button type="button" variant="danger" disabled={mutation.isPending} onClick={remove}><Trash2 />Xóa ảnh</Button>
              </div>
            </div>
          </div>
        )}

        {sampleLoading && <p role="status" className="text-sm text-secondary">Đang tải ảnh mẫu…</p>}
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
          <Button type="button" className="sm:ml-auto" disabled={!dimensions || sampleLoading || mutation.isPending} onClick={submit}><ScanLine />Bắt đầu nhận diện</Button>
        </div>
      </section>

      <SamplePicker selected={sampleId} disabled={mutation.isPending} onSelect={(sample) => void chooseSample(sample)} />

      <aside className="grid gap-3 sm:grid-cols-2">
        <div className="panel p-4"><h2 className="font-bold">Chụp ảnh rõ hơn</h2><ul className="mt-2 space-y-1.5 text-sm text-secondary">{photoTips.map((tip) => <li key={tip} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-forest" aria-hidden="true" />{tip}</li>)}</ul></div>
        <div className="panel p-4"><h2 className="flex items-center gap-2 font-bold"><LockKeyhole className="size-4 text-forest" aria-hidden="true" />Quyền riêng tư</h2><p className="mt-2 text-sm leading-6 text-secondary">{isMock ? "Ảnh ở trong bộ nhớ của trang khi chạy mô phỏng." : "Ảnh được gửi đến API để phân tích với tùy chọn lưu kết quả tắt."}</p></div>
      </aside>
    </div>
  );
}
