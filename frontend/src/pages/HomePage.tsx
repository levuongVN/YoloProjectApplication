import { ArrowRight, BookOpen, Camera, Cpu, Database, Info, Layers, Leaf, ScanLine, Server, Stethoscope } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "../components/ui/Button";
import { Skeleton } from "../components/ui/Skeleton";
import { env } from "../config/env";
import { DiseaseCard } from "../features/disease-library/DiseaseCard";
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
  const architecture = [
    { icon: Layers, title: "React Frontend", description: "Chọn ảnh, đọc báo cáo và tra cứu thư viện." },
    { icon: Server, title: "ASP.NET Core + ONNX Runtime", status: activeModel ? `${activeModel.name} đang sẵn sàng` : undefined,
      description: "API kiểm tra ảnh và chạy Object Detection trực tiếp qua ONNX Runtime khi model sẵn sàng." },
    { icon: Database, title: "Supabase", description: "Xác thực tài khoản, lưu lịch sử PostgreSQL và quản lý ảnh riêng tư." },
  ];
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

      <section className="shell">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div><h2 className="section-title">Các nhóm bệnh lá cà chua</h2><p className="mt-2 max-w-2xl leading-7 text-secondary">Tra cứu triệu chứng và phân biệt những dấu hiệu thường gặp.</p></div>
          <Button asChild variant="secondary"><Link to="/thu-vien-benh">Xem toàn bộ thư viện</Link></Button>
        </div>
        {catalog.isPending && <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4" role="status" aria-label="Đang tải danh mục">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-56 bg-line" />)}</div>}
        {catalog.isError && <p className="mt-5 text-sm text-muted">Thư viện tạm thời chưa tải được.</p>}
        {catalog.data && catalog.data.length > 0 && <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{catalog.data.slice(0, 4).map((disease) => <DiseaseCard key={disease.id} disease={disease} />)}</div>}
        {catalog.data?.length === 0 && <p className="mt-5 text-sm text-muted">Thư viện chưa có mục được công khai.</p>}
      </section>

      <section className="shell">
        <div className="panel p-5 sm:p-7">
          <h2 className="section-title">Kiến trúc hệ thống</h2>
          <p className="mt-2 leading-7 text-secondary">React gửi ảnh đến API .NET. Khi lưu kết quả, API kết nối PostgreSQL và Storage riêng tư.</p>
          <ol className="mt-5 grid gap-4 md:grid-cols-3 md:gap-8">
            {architecture.map(({ icon: Icon, title, description, status }, index) => (
              <li key={title} className="relative rounded-xl border border-line bg-paper p-4">
                <span className="icon-tile"><Icon className="size-5" aria-hidden="true" /></span>
                {index < architecture.length - 1 && <ArrowRight className="absolute top-1/2 -right-6 hidden size-5 -translate-y-1/2 text-forest md:block" aria-hidden="true" />}
                <h3 className="mt-3 text-sm font-bold">{title}</h3>
                {status && <p className="mt-1 text-xs font-semibold text-forest">{status}</p>}
                <p className="mt-1.5 text-sm leading-6 text-secondary">{description}</p>
              </li>
            ))}
          </ol>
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
