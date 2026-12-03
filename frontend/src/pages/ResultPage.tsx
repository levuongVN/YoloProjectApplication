import { motion } from "motion/react";
import { AlertTriangle, BookOpen, CheckCircle2, Clock3, FlaskConical, Info, Leaf, RefreshCw, Save, ThumbsDown, ThumbsUp } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { MockBadge } from "../components/ui/MockBadge";
import { formatPercent } from "../lib/utils";
import { readMockPrediction } from "../lib/mockPrediction";
import type { PredictionResult } from "../types/prediction";

const fallback: PredictionResult = {
  mode: "mock", imageUrl: "", predictedClass: "early_blight", displayNameVi: "Bệnh đốm vòng", displayNameEn: "Early blight", confidence: .87, isLowConfidence: false, inferenceTimeMs: 148, modelName: "Mock Tomato Leaf", modelVersion: "mock-0.1",
  topPredictions: [{ className: "early_blight", displayName: "Đốm vòng", confidence: .87 }, { className: "septoria_leaf_spot", displayName: "Đốm lá Septoria", confidence: .08 }, { className: "healthy", displayName: "Lá khỏe", confidence: .05 }],
};

export function ResultPage() {
  const location = useLocation();
  const result = (location.state as PredictionResult | null) ?? readMockPrediction() ?? fallback;
  return (
    <div className="shell py-12 md:py-16">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div><p className="section-kicker">Kết quả nhận diện</p><h1 className="mt-2 font-display text-4xl font-semibold text-forest md:text-5xl">Báo cáo chiếc lá</h1></div>
        <MockBadge />
      </div>

      <div className="grid gap-6 lg:grid-cols-[.92fr_1.08fr]">
        <section className="overflow-hidden rounded-[2rem] border border-forest/10 bg-white p-3 shadow-[0_20px_60px_rgba(23,77,54,.08)]">
          <div className="grid aspect-[4/3] place-items-center overflow-hidden rounded-[1.45rem] bg-mist">
            {result.imageUrl ? <img src={result.imageUrl} alt="Lá cà chua được phân tích" className="h-full w-full object-contain" /> : <div className="text-center text-muted"><Leaf className="mx-auto size-20 text-leaf/40" /><p className="mt-4 text-sm">Ảnh xem trước chỉ có trong phiên đã chọn</p></div>}
          </div>
          <div className="grid grid-cols-2 gap-3 p-3 pt-5">
            <div className="rounded-2xl bg-mist p-4"><p className="flex items-center gap-2 text-xs text-muted"><Clock3 className="size-4" />Thời gian mô phỏng</p><p className="mt-2 text-xl font-bold text-forest">{result.inferenceTimeMs} ms</p></div>
            <div className="rounded-2xl bg-mist p-4"><p className="flex items-center gap-2 text-xs text-muted"><FlaskConical className="size-4" />Phiên bản</p><p className="mt-2 text-sm font-bold text-forest">{result.modelVersion}</p></div>
          </div>
        </section>

        <section className="rounded-[2rem] border border-forest/10 bg-white p-6 shadow-[0_20px_60px_rgba(23,77,54,.08)] md:p-9">
          <div className="flex items-start justify-between gap-5"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-alert">Kết quả mô phỏng phù hợp nhất</p><h2 className="mt-3 font-display text-4xl font-semibold tracking-[-.03em] text-forest md:text-5xl">{result.displayNameVi}</h2><p className="mt-2 text-lg italic text-muted">{result.displayNameEn}</p></div><div className="grid size-13 shrink-0 place-items-center rounded-full bg-amber-50 text-amber-700"><AlertTriangle /></div></div>
          <div className="mt-8">
            <div className="mb-3 flex items-end justify-between"><span className="text-sm font-semibold text-muted">Độ tin cậy của dự đoán</span><span className="font-display text-4xl font-bold text-forest">{formatPercent(result.confidence)}</span></div>
            <div className="h-3 overflow-hidden rounded-full bg-forest/8"><motion.div initial={{ width: 0 }} animate={{ width: `${result.confidence * 100}%` }} transition={{ duration: .8, delay: .2 }} className="h-full rounded-full bg-leaf" /></div>
            <p className="mt-3 flex gap-2 text-xs leading-5 text-muted"><Info className="mt-0.5 size-4 shrink-0" />Đây là độ tin cậy của một kết quả mô phỏng, không phải độ chính xác tổng thể của model.</p>
          </div>
          <div className="mt-8 border-t border-forest/10 pt-6"><p className="text-sm font-bold text-forest">Các khả năng hàng đầu</p><div className="mt-4 space-y-3">{result.topPredictions.map((item, index) => <div key={item.className} className="grid grid-cols-[22px_1fr_auto] items-center gap-3"><span className="text-xs font-bold text-muted">0{index + 1}</span><div><div className="mb-1 flex justify-between text-sm"><span>{item.displayName}</span></div><div className="h-1.5 overflow-hidden rounded-full bg-forest/7"><div className="h-full rounded-full bg-forest/60" style={{ width: `${item.confidence * 100}%` }} /></div></div><span className="text-sm font-semibold text-forest">{formatPercent(item.confidence)}</span></div>)}</div></div>
        </section>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_.6fr]">
        <section className="rounded-[2rem] border border-forest/10 bg-mist p-7 md:p-9">
          <div className="flex items-center gap-3"><BookOpen className="text-leaf" /><h2 className="font-display text-3xl font-semibold text-forest">Thông tin tham khảo</h2></div>
          <div className="mt-7 grid gap-7 md:grid-cols-2">
            <div><h3 className="font-semibold text-forest">Dấu hiệu thường gặp</h3><ul className="mt-3 space-y-2 text-sm leading-6 text-muted"><li>Đốm nâu có các vòng đồng tâm trên lá già.</li><li>Vùng quanh đốm có thể chuyển vàng.</li><li>Lá bị ảnh hưởng nặng có thể khô và rụng.</li></ul></div>
            <div><h3 className="font-semibold text-forest">Bước tiếp theo an toàn</h3><ul className="mt-3 space-y-2 text-sm leading-6 text-muted"><li>Chụp thêm mặt trước và mặt sau của nhiều lá.</li><li>Đối chiếu điều kiện vườn và tốc độ lan.</li><li>Nhờ cán bộ nông nghiệp xác nhận trước xử lý.</li></ul></div>
          </div>
          <div className="mt-7 rounded-2xl border border-amber-300/60 bg-amber-50 p-4 text-sm leading-6 text-amber-900"><strong>Lưu ý:</strong> Nội dung này là dữ liệu minh họa cho giao diện và chưa được dùng làm khuyến cáo canh tác. Production phải lấy nội dung đã duyệt và nguồn tham khảo từ database.</div>
        </section>
        <aside className="rounded-[2rem] bg-forest p-7 text-white md:p-9"><CheckCircle2 className="size-8 text-sage" /><h2 className="mt-5 font-display text-3xl font-semibold">Kết quả này có hữu ích?</h2><p className="mt-3 text-sm leading-6 text-white/70">Phản hồi sẽ giúp đánh giá model thật khi chức năng tài khoản được kết nối.</p><div className="mt-7 grid grid-cols-2 gap-3"><button className="focus-ring flex min-h-12 items-center justify-center gap-2 rounded-full bg-white/12 text-sm font-semibold hover:bg-white/20"><ThumbsUp className="size-4" />Đúng</button><button className="focus-ring flex min-h-12 items-center justify-center gap-2 rounded-full bg-white/12 text-sm font-semibold hover:bg-white/20"><ThumbsDown className="size-4" />Chưa đúng</button></div><button disabled className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-full border border-white/15 text-sm font-semibold text-white/50"><Save className="size-4" />Đăng nhập để lưu</button></aside>
      </div>

      <div className="mt-8 flex justify-center"><Link to="/nhan-dien" className="focus-ring inline-flex min-h-12 items-center gap-2 rounded-full border border-forest/18 bg-white px-6 font-semibold text-forest transition hover:-translate-y-0.5"><RefreshCw className="size-4" />Nhận diện ảnh khác</Link></div>
    </div>
  );
}

