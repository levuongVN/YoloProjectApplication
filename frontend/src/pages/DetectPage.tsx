import { AnimatePresence, motion } from "motion/react";
import { AlertCircle, Camera, Check, FileImage, ImagePlus, LoaderCircle, LockKeyhole, RefreshCw, ScanLine, ShieldCheck, Trash2, UploadCloud } from "lucide-react";
import { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { LocalImage } from "../components/ui/LocalImage";
import { Skeleton } from "../components/ui/Skeleton";
import { MockBadge } from "../components/ui/MockBadge";
import { env } from "../config/env";
import { usePrediction } from "../hooks/usePrediction";
import { mockScenarios, type MockScenario } from "../services/mockPredictionService";
import type { PredictionSession } from "../types/prediction";

const MAX_BYTES = env.maxUploadMb * 1024 * 1024;
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];

function validateImage(file: File): string | null {
  if (!ACCEPTED_TYPES.includes(file.type)) return "Chỉ hỗ trợ ảnh JPEG, PNG hoặc WebP.";
  if (file.size === 0) return "Tệp ảnh đang trống.";
  if (file.size > MAX_BYTES) return `Ảnh vượt quá giới hạn ${env.maxUploadMb} MB. Vui lòng chọn ảnh nhỏ hơn.`;
  return null;
}

export function DetectPage({ onComplete }: { onComplete: (session: PredictionSession) => void }) {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [scenario, setScenario] = useState<MockScenario>("disease");
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  const mutation = usePrediction();
  const isMock = env.mode === "mock";

  const chooseFile = (nextFile?: File) => {
    if (!nextFile || mutation.isPending) return;
    const issue = validateImage(nextFile);
    if (issue) { setError(issue); return; }
    setFile(nextFile);
    setError(null);
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    chooseFile(event.currentTarget.files?.[0]);
    event.currentTarget.value = "";
  };

  const clearFile = () => {
    setFile(null);
    setError(null);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault(); setDragging(false); chooseFile(event.dataTransfer.files[0]);
  };

  const submit = () => {
    if (!file || mutation.isPending) return;
    setError(null);
    mutation.mutate({ file, scenario }, {
      onSuccess(result) {
        onComplete({ file, result });
        navigate("/ket-qua");
        if (result.prediction && !result.prediction.isLowConfidence) toast.success("Báo cáo đã sẵn sàng.");
      },
      onError(issue) {
        setError(issue instanceof Error ? issue.message : "Không thể xử lý ảnh. Vui lòng thử lại.");
      },
    });
  };

  return (
    <div className="shell py-12 md:py-18">
      <div className="mx-auto max-w-5xl">
        <div className="text-center">
          {isMock && <MockBadge />}
          <p className="section-kicker mt-6">Nhận diện bệnh</p>
          <h1 className="mt-3 font-display text-5xl font-semibold tracking-[-.04em] text-forest md:text-7xl">Cho chúng tôi xem<br />chiếc lá của bạn.</h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg leading-8 text-muted">Chọn ảnh rõ nét, ưu tiên để chiếc lá chiếm phần lớn khung hình.</p>
        </div>

        <div className="mt-12 grid gap-5 lg:grid-cols-[1fr_300px]">
          <div>
            <AnimatePresence mode="wait">
              {!file ? (
                <motion.div key="dropzone" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  className={`drop-zone ${dragging ? "drop-zone-active" : ""}`}
                  onDragEnter={(event) => { event.preventDefault(); setDragging(true); }}
                  onDragOver={(event) => event.preventDefault()}
                  onDragLeave={() => setDragging(false)} onDrop={handleDrop}>
                  <div className="grid size-18 place-items-center rounded-3xl bg-forest text-white shadow-lg"><UploadCloud className="size-8" /></div>
                  <h2 className="mt-6 font-display text-3xl font-semibold text-forest">Thả ảnh chiếc lá vào đây</h2>
                  <p className="mt-2 text-muted">hoặc chọn một cách bên dưới</p>
                  <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                    <button type="button" onClick={() => inputRef.current?.click()} className="focus-ring inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-forest px-6 font-semibold text-white transition hover:-translate-y-0.5"><ImagePlus className="size-5" />Chọn từ thiết bị</button>
                    <button type="button" onClick={() => cameraRef.current?.click()} className="focus-ring inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-forest/20 bg-white px-6 font-semibold text-forest transition hover:-translate-y-0.5"><Camera className="size-5" />Chụp ảnh</button>
                  </div>
                  <p className="mt-7 text-sm text-muted">JPEG, PNG, WebP · tối đa {env.maxUploadMb} MB</p>
                </motion.div>
              ) : (
                <motion.div key="preview" initial={{ opacity: 0, scale: .98 }} animate={{ opacity: 1, scale: 1 }} className="overflow-hidden rounded-[2rem] border border-forest/12 bg-white p-3 shadow-[0_20px_60px_rgba(23,77,54,.1)]">
                  <div className="relative aspect-[4/3] overflow-hidden rounded-[1.45rem] bg-mist">
                    <LocalImage file={file} alt="Ảnh lá cà chua đã chọn" />
                    {mutation.isPending && (
                      <div className="absolute inset-0 grid place-items-center bg-forest/88 text-white backdrop-blur-sm" role="status">
                        <div className="px-4 text-center">
                          <ScanLine className="scan-icon mx-auto size-14" aria-hidden="true" />
                          <p className="mt-5 font-display text-3xl font-semibold">{isMock ? "Đang mô phỏng phân tích ảnh…" : "Đang gửi và phân tích ảnh…"}</p>
                          <Skeleton className="mx-auto mt-4 h-2 w-36 bg-white/30" />
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col gap-4 px-2 pb-2 pt-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 items-center gap-3"><div className="grid size-10 shrink-0 place-items-center rounded-xl bg-mist"><FileImage className="size-5 text-forest" /></div><div className="min-w-0"><p className="truncate text-sm font-semibold text-ink">{file?.name}</p><p className="text-xs text-muted">{file ? (file.size / 1024 / 1024).toFixed(2) : "0"} MB · Sẵn sàng</p></div></div>
                    <div className="flex gap-2"><button type="button" onClick={() => inputRef.current?.click()} disabled={mutation.isPending} className="focus-ring grid size-10 place-items-center rounded-full border border-forest/15 text-forest hover:bg-mist" aria-label="Đổi ảnh"><RefreshCw className="size-4" /></button><button type="button" onClick={clearFile} disabled={mutation.isPending} className="focus-ring grid size-10 place-items-center rounded-full border border-red-200 text-alert hover:bg-red-50" aria-label="Xóa ảnh"><Trash2 className="size-4" /></button></div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {error && <div className="mt-4 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800" role="alert"><AlertCircle className="mt-0.5 size-5 shrink-0" /><span>{error}</span></div>}
            <input ref={inputRef} type="file" aria-label="Ảnh từ thiết bị" accept="image/jpeg,image/png,image/webp" hidden onChange={handleFileChange} />
            <input ref={cameraRef} type="file" aria-label="Ảnh từ camera" accept="image/*" capture="environment" hidden onChange={handleFileChange} />
            {isMock && import.meta.env.DEV && (
              <label className="mt-5 flex flex-col gap-2 text-sm font-semibold text-forest">
                Kịch bản mô phỏng
                <select className="focus-ring min-h-11 rounded-xl border border-forest/25 bg-white px-4" value={scenario} disabled={mutation.isPending} onChange={(event) => {
                  const value = event.target.value;
                  if (Object.hasOwn(mockScenarios, value)) {
                    setScenario(value as MockScenario);
                    setError(null);
                  }
                }}>
                  {Object.entries(mockScenarios).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
                </select>
              </label>
            )}

            <button type="button" disabled={!file || mutation.isPending} onClick={submit} className="focus-ring mt-5 inline-flex min-h-14 w-full items-center justify-center gap-3 rounded-full bg-alert px-7 text-base font-bold text-white shadow-[0_12px_30px_rgba(190,72,50,.22)] transition hover:-translate-y-0.5 hover:bg-[#a9402f] disabled:pointer-events-none disabled:opacity-45">
              {mutation.isPending ? <><LoaderCircle className="size-5 animate-spin" />Đang xử lý…</> : <><ScanLine className="size-5" />Bắt đầu nhận diện</>}
            </button>
          </div>

          <aside className="space-y-4">
            <div className="rounded-[1.6rem] border border-forest/10 bg-mist p-6"><p className="text-xs font-bold uppercase tracking-[.15em] text-leaf">Ảnh tốt hơn, tín hiệu rõ hơn</p><ul className="mt-5 space-y-4 text-sm leading-6 text-muted">{["Chụp một lá chiếm phần lớn khung hình", "Dùng ánh sáng tự nhiên, tránh bóng gắt", "Giữ máy ổn định và lấy nét mặt lá"].map((item) => <li key={item} className="flex gap-3"><Check className="mt-1 size-4 shrink-0 text-leaf" />{item}</li>)}</ul></div>
            <div className="rounded-[1.6rem] border border-forest/10 bg-white p-6"><div className="flex items-center gap-3 text-forest"><LockKeyhole className="size-5" /><p className="font-semibold">Quyền riêng tư</p></div><p className="mt-3 text-sm leading-6 text-muted">{isMock ? "Ảnh mô phỏng chỉ tồn tại trong bộ nhớ của trang." : "Ảnh được gửi đến máy chủ để phân tích với tùy chọn lưu kết quả tắt."}</p></div>
            <div className="flex items-center gap-3 px-2 text-xs leading-5 text-muted"><ShieldCheck className="size-5 shrink-0 text-leaf" />Backend sẽ kiểm tra nội dung ảnh thực tế trước khi chuyển đến AI.</div>
          </aside>
        </div>
      </div>
    </div>
  );
}

