import { ArrowRight, BookOpen, Camera, Cpu, Info, Leaf, ScanLine, Stethoscope } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "../components/ui/Button";
import { env } from "../config/env";
import { getDiseasePhoto } from "../features/disease-library/diseasePhotos";
import { formatResearchPercent, officialModel, scopeGroups, scopeSummary, testMetrics } from "../features/model/officialModel";
import { LazyLeafInspector } from "../features/leaf-inspector/LazyLeafInspector";
import { useDiseases } from "../hooks/useDiseases";
import { usePredictionHealth } from "../hooks/usePredictionHealth";

const steps = [
  { icon: Camera, title: "Tải hoặc chụp ảnh lá", description: "Chọn một lá rõ nét trong ảnh JPEG, PNG hoặc WebP. Giữ lá ở giữa khung hình." },
  { icon: Cpu, title: "Phân tích ảnh", description: "Hệ thống kiểm tra ảnh và chuẩn hóa kết quả để bạn có thể xem lớp dự đoán và độ tin cậy." },
  { icon: Stethoscope, title: "Đọc kết quả", description: "Xem những vùng được phát hiện và đối chiếu với kiến thức có nguồn." },
];

export function HomePage() {
  const catalog = useDiseases();
  const health = usePredictionHealth().data;
  const activeModel = health?.modelReady && health.modelLoaded ? health.model : null;
  const simulated = env.mode === "mock" || health?.predictionMode === "mock";
  return (
    <div className="space-y-10 pb-12 sm:space-y-15 sm:pb-16">
      <section className="botanical-hero border-b border-green-950/10">
        <div className="shell grid items-center gap-6 py-8 sm:gap-9 sm:py-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.02fr)] lg:gap-12 lg:py-12">
          <div className="space-y-5">
            <p className="inline-flex items-center gap-2 rounded-md border border-green-200 bg-mist px-2.5 py-1 text-xs font-semibold text-forest"><Leaf className="size-3.5" aria-hidden="true" />Hệ thống AI hỗ trợ canh tác cà chua</p>
            <h1 className="max-w-[16ch] text-[30px] leading-[1.13] font-bold tracking-tight sm:text-[43px] lg:text-[46px]">Nhận diện sớm <span className="text-forest">bệnh trên lá cà chua</span> với trí tuệ nhân tạo</h1>
            <p className="text-base leading-7 text-secondary">Kiểm tra nhanh dấu hiệu trên lá cà chua qua ảnh. Xem độ tin cậy của từng dự đoán và đối chiếu triệu chứng trong thư viện có nguồn tham khảo.</p>
            <div className="flex flex-col gap-3 pt-1 sm:flex-row">
              <Button asChild size="lg"><Link to="/nhan-dien"><ScanLine />Bắt đầu nhận diện</Link></Button>
              <Button asChild size="lg" variant="secondary"><Link to="/thu-vien-benh"><BookOpen />Xem thư viện bệnh</Link></Button>
            </div>
            <p className="flex items-start gap-2 text-sm leading-6 text-muted"><Info className="mt-1 size-4 shrink-0" aria-hidden="true" />{simulated
              ? "Chế độ mô phỏng – chưa sử dụng AI thật." : activeModel
                ? `${activeModel.name} đang sẵn sàng phát hiện vùng trên ảnh qua API.`
                : "Trạng thái sẵn sàng của model sẽ hiển thị sau khi API xác nhận."}</p>
          </div>
          <LazyLeafInspector compact />
        </div>
      </section>

      <section className="shell">
        <h2 className="section-title">Quy trình nhận diện 3 bước</h2>
        <p className="mt-2 max-w-2xl leading-7 text-secondary">Từ một ảnh lá đến báo cáo bạn có thể đọc ngay tại vườn.</p>
        <ol className="mt-5 grid gap-4 md:grid-cols-3">
          {steps.map(({ icon: Icon, title, description }, index) => (
            <li key={title} className="panel interactive-card relative p-4 sm:p-5">
              <div className="flex items-center justify-between gap-3">
                <span className="icon-tile"><Icon className="size-5" aria-hidden="true" /></span>
                <span className="text-xs font-bold text-forest">Bước {index + 1}</span>
              </div>
              {index < steps.length - 1 && <ArrowRight className="absolute top-8 -right-4 z-10 hidden size-4 bg-paper text-forest md:block" aria-hidden="true" />}
              <h3 className="mt-4 font-bold">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-secondary">{description}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="shell" aria-labelledby="model-scope">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div><h2 id="model-scope" className="section-title">AI có thể nhận diện những gì?</h2><p className="mt-2 leading-7 text-secondary">{officialModel.name} hỗ trợ {scopeSummary} trên lá cà chua.</p></div>
          <Button asChild variant="secondary"><Link to="/thu-vien-benh?ai=ho-tro">Xem trong thư viện</Link></Button>
        </div>
        <div className="mt-5 grid gap-4 md:grid-cols-[2fr_1fr_1fr]">
          {scopeGroups.map(({ label, classes }) => <div key={label} className="panel min-w-0 p-4">
            <h3 className="font-bold">{classes.length} {label}</h3>
            <ul className={`mt-3 grid gap-2 ${classes.length > 2 ? "sm:grid-cols-2" : ""}`}>
              {classes.map((entry) => {
                const row = catalog.data?.find((item) => item.className === entry.key);
                const photo = getDiseasePhoto(entry.key);
                return <li key={entry.key} className="min-w-0">
                  <Link className="flex min-h-11 items-center gap-2 rounded-lg p-1 text-sm font-semibold text-forest hover:bg-mist hover:underline"
                    to={row ? `/thu-vien-benh?benh=${encodeURIComponent(row.id)}` : "/ve-mo-hinh"}>
                    {photo && <img src={photo.url} loading="lazy" decoding="async" alt="" width={34} height={34} className="size-8 shrink-0 rounded bg-mist object-cover" />}
                    <span className="min-w-0 wrap-anywhere">{entry.label}</span>
                  </Link>
                </li>;
              })}
            </ul>
          </div>)}
        </div>
      </section>

      <section className="shell" aria-labelledby="test-summary">
        <div className="panel p-5 sm:p-7">
          <h2 id="test-summary" className="section-title">Kết quả thực nghiệm YOLO26-M</h2>
          <p className="mt-2 leading-7 text-secondary">Các chỉ số được đo ngoại tuyến trên tập Test của nghiên cứu.</p>
          <dl className="mt-4 grid grid-cols-2 gap-x-5 gap-y-3 sm:grid-cols-4">
            {testMetrics.map(({ name, value }) => <div key={name}><dt className="text-sm text-secondary">{name}</dt><dd className="text-xl font-bold tabular-nums text-forest">{formatResearchPercent(value)}</dd></div>)}
          </dl>
          <Button asChild variant="secondary" className="mt-5"><Link to="/ve-mo-hinh">Xem dữ liệu, phương pháp và giới hạn <ArrowRight /></Link></Button>
        </div>
      </section>

      <section className="shell">
        <div className="flex flex-wrap items-center justify-between gap-5 rounded-2xl bg-linear-to-br from-green-950 to-forest px-5 py-7 text-white shadow-sm sm:px-8">
          <div><h2 className="section-title">Bạn có ảnh lá cần kiểm tra?</h2><p className="mt-2 text-sm text-green-50">Có thể thử ngay trên trình duyệt mà không cần đăng nhập.</p></div>
          <Button asChild variant="secondary"><Link to="/nhan-dien"><ScanLine />Kiểm tra ảnh lá</Link></Button>
        </div>
      </section>
    </div>
  );
}
