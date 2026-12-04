import { AlertTriangle, CheckCircle2, ScanLine } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "../../components/ui/Button";
import { Progress } from "../../components/ui/Progress";
import { formatPercent } from "../../lib/utils";
import type { PredictionResult } from "../../types/prediction";

const retryTips = ["Dùng ánh sáng tự nhiên và tránh bóng đổ.", "Đưa lá vào giữa khung hình và lấy nét vào mặt lá.", "Chọn nền đơn giản, tránh để nhiều lá chồng lên nhau."];
const mockNamesEn: Record<string, string> = { early_blight: "Early blight", late_blight: "Late blight", healthy: "Healthy leaf" };

export function PredictionSummary({ result }: { result: PredictionResult }) {
  const { prediction, disease, topPredictions } = result;
  const detection = result.model.taskType === "detection";
  if (!prediction) {
    return (
      <section className="panel space-y-3 p-5 sm:p-6">
        <h2 className="text-xl font-bold">{detection ? "Chưa phát hiện vùng phù hợp" : "Không tìm thấy kết quả phù hợp"}</h2>
        <p className="text-sm leading-6 text-secondary">{detection
          ? "Hãy chọn ảnh lá cà chua rõ nét, đủ sáng và đặt lá giữa khung hình."
          : "Hãy thử một ảnh khác với chiếc lá nằm giữa khung hình."}</p>
      </section>
    );
  }

  const healthy = /^(?:tomato___)?healthy$/i.test(prediction.className);
  const primaryRegion = result.detections.find((item) => item.className === prediction.className);
  const vi = disease?.displayNameVi ?? topPredictions.find((item) => item.className === prediction.className)?.displayName
    ?? primaryRegion?.displayNameVi ?? (healthy ? "Lá khỏe" : prediction.className);
  const en = disease?.displayNameEn ?? (result.mode === "mock" ? mockNamesEn[prediction.className] : undefined);
  const score = formatPercent(prediction.confidence);

  return (
    <section className={`space-y-4 rounded-2xl border p-4 shadow-sm sm:p-6 ${prediction.isLowConfidence ? "border-amber-300 bg-amber-50" : "border-green-200 bg-linear-to-br from-mist to-white"}`}>
      {prediction.isLowConfidence ? (
        <>
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-800"><AlertTriangle className="size-5" aria-hidden="true" /></span>
            <div><h2 className="text-lg font-bold text-amber-950">Chưa đủ cơ sở nhận diện</h2><p className="mt-1 text-sm leading-6 text-amber-950">Hãy chụp lại ảnh theo hướng dẫn bên dưới.</p></div>
          </div>
        </>
      ) : (
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="mb-1 text-sm font-semibold text-muted">{detection ? "Kết quả phát hiện chính" : "Kết quả dự đoán chính"}</p>
            <h2 className="break-words text-2xl font-bold">{vi}</h2>
            {en && <p className="mt-1 wrap-anywhere text-sm text-muted">{en}</p>}
          </div>
          <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${healthy ? "border-green-200 bg-mist text-forest" : "border-amber-200 bg-amber-50 text-amber-950"}`}>{healthy && <CheckCircle2 className="size-4" aria-hidden="true" />}{healthy ? "Mẫu khỏe" : primaryRegion?.category === "pest" ? "Có dấu hiệu sâu hại" : "Có dấu hiệu bệnh"}</span>
        </div>
      )}
      <div>
        <div className="mb-2 flex items-end justify-between gap-3"><span className="text-sm font-semibold text-secondary">Độ tin cậy dự đoán</span><strong className={`text-2xl leading-none tabular-nums ${prediction.isLowConfidence ? "text-amber-900" : "text-forest"}`}>{score}</strong></div>
        <Progress tone={prediction.isLowConfidence ? "warning" : "primary"} value={prediction.confidence * 100} aria-label="Độ tin cậy của dự đoán" />
        <p className="mt-2 text-xs leading-5 text-muted">{detection ? "Độ tin cậy áp dụng cho vùng được chọn làm kết quả chính." : "Độ tin cậy áp dụng cho ảnh này."} Độ chính xác tổng thể của mô hình được đo trên tập đánh giá.</p>
        {healthy && !prediction.isLowConfidence && <p className="mt-2 text-sm leading-6 text-secondary">{detection
          ? "Model phát hiện vùng lá giống nhóm lá khỏe. Hãy kiểm tra thêm các lá khác nếu cây có dấu hiệu bất thường."
          : "Ảnh này giống nhóm lá khỏe. Hãy kiểm tra thêm các lá khác nếu cây có dấu hiệu bất thường."}</p>}
      </div>
      {prediction.isLowConfidence && (
        <>
          <div className="rounded-xl border border-amber-200 bg-white p-3 sm:p-4">
            <h3 className="mb-2 text-sm font-bold">Hướng dẫn chụp lại</h3>
            <ul className="space-y-1 text-sm leading-6 text-secondary">{retryTips.map((tip) => <li key={tip} className="flex gap-2"><CheckCircle2 className="mt-1 size-4 shrink-0 text-amber-800" aria-hidden="true" />{tip}</li>)}</ul>
          </div>
          <Button asChild variant="secondary"><Link to="/nhan-dien"><ScanLine />Chụp hoặc tải lại ảnh</Link></Button>
        </>
      )}
    </section>
  );
}

export function TopPredictions({ result }: { result: PredictionResult }) {
  if (result.topPredictions.length === 0) return null;
  const primaryPrediction = result.prediction?.isLowConfidence ? null : result.prediction;
  return (
    <section className="panel space-y-3 p-4 sm:p-5">
      <h2 className="text-sm font-bold">{result.model.taskType === "detection" ? "Các lớp được phát hiện" : "Các khả năng hàng đầu"}</h2>
      {result.model.taskType === "detection" && <p className="text-xs text-muted">Tối đa 3 lớp theo độ tin cậy cao nhất của một vùng thuộc mỗi lớp.</p>}
      {result.prediction?.isLowConfidence && <p className="text-xs text-muted">Các khả năng dưới đây chỉ dùng để tham khảo.</p>}
      <ul className="space-y-3">
        {result.topPredictions.map((item, index) => {
          const name = item.displayName ?? item.className;
          const tone = index === 0 && primaryPrediction?.className === item.className && primaryPrediction.confidence === item.confidence ? "primary" : "neutral";
          return <li key={`${item.className}-${index}`}><div className="mb-1.5 flex justify-between gap-2 text-sm"><span className="min-w-0 wrap-anywhere">{name}</span><span className="shrink-0 font-semibold tabular-nums">{formatPercent(item.confidence)}</span></div><Progress tone={tone} className="h-1.5" value={item.confidence * 100} aria-label={name} /></li>;
        })}
      </ul>
    </section>
  );
}
