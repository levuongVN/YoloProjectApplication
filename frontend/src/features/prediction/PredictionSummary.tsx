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
  if (!prediction) {
    return (
      <section className="panel space-y-3 p-5 sm:p-6">
        <h2 className="text-xl font-bold">Không tìm thấy kết quả phù hợp</h2>
        <p className="text-sm leading-6 text-secondary">Hãy thử một ảnh khác với chiếc lá nằm giữa khung hình.</p>
      </section>
    );
  }

  const healthy = /^(?:tomato___)?healthy$/i.test(prediction.className);
  const vi = disease?.displayNameVi ?? topPredictions.find((item) => item.className === prediction.className)?.displayName
    ?? (healthy ? "Lá khỏe" : prediction.className);
  const en = disease?.displayNameEn ?? (result.mode === "mock" ? mockNamesEn[prediction.className] : undefined);
  const score = formatPercent(prediction.confidence);

  return (
    <section className={`space-y-5 rounded-2xl border p-5 shadow-sm sm:p-6 ${prediction.isLowConfidence ? "border-amber-300 bg-amber-50" : "border-line bg-white"}`}>
      {prediction.isLowConfidence ? (
        <>
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-800"><AlertTriangle className="size-5" aria-hidden="true" /></span>
            <div><h2 className="text-lg font-bold text-amber-950">Chưa đủ cơ sở nhận diện</h2><p className="mt-1 text-sm leading-6 text-amber-950">Độ tin cậy của ảnh này là {score}. Hãy chụp lại để có thêm thông tin.</p></div>
          </div>
          <div className="rounded-xl border border-amber-200 bg-white p-4">
            <h3 className="mb-2 text-sm font-bold">Hướng dẫn chụp lại</h3>
            <ul className="space-y-2 text-sm leading-6 text-secondary">{retryTips.map((tip) => <li key={tip} className="flex gap-2"><CheckCircle2 className="mt-1 size-4 shrink-0 text-forest" aria-hidden="true" />{tip}</li>)}</ul>
          </div>
        </>
      ) : (
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="mb-1 text-sm font-semibold text-muted">Kết quả dự đoán chính</p>
            <h2 className="break-words text-2xl font-bold">{vi}</h2>
            <p className="mt-1 break-all text-sm text-muted">{en && `${en} · `}<code>{prediction.className}</code></p>
          </div>
          <span className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${healthy ? "border-green-200 bg-mist text-forest" : "border-amber-200 bg-amber-50 text-amber-950"}`}>{healthy ? "Mẫu khỏe" : "Có dấu hiệu bệnh"}</span>
        </div>
      )}
      <div>
        <div className="mb-2 flex justify-between gap-3 text-sm"><span className="font-semibold text-secondary">Độ tin cậy dự đoán</span><strong className="text-forest">{score}</strong></div>
        <Progress value={prediction.confidence * 100} aria-label="Độ tin cậy của dự đoán" />
        <p className="mt-2 text-xs leading-5 text-muted">Điểm tin cậy dành cho ảnh đang xem. Độ chính xác tổng thể cần được đo trên tập đánh giá.</p>
      </div>
      {topPredictions.length > 0 && (
        <div className="space-y-3 border-t border-line pt-4">
          <h3 className="text-sm font-bold">Các khả năng hàng đầu</h3>
          <ul className="space-y-3">
            {topPredictions.map((item, index) => {
              const name = item.displayName ?? item.className;
              return <li key={`${item.className}-${index}`}><div className="mb-1 flex justify-between gap-2 text-sm"><span className="min-w-0 break-words">{name}</span><span className="shrink-0 font-semibold">{formatPercent(item.confidence)}</span></div><Progress className="h-1.5" value={item.confidence * 100} aria-label={name} /></li>;
            })}
          </ul>
        </div>
      )}
      {result.detections.length > 0 && <p className="text-sm text-muted">Số vùng phát hiện: {result.detections.length}</p>}
      {prediction.isLowConfidence && <Button asChild variant="secondary"><Link to="/nhan-dien"><ScanLine />Chụp hoặc tải lại ảnh</Link></Button>}
    </section>
  );
}
