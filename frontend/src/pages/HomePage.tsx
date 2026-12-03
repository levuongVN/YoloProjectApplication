import { BookOpen, Camera, Cpu, Info, Layers, Leaf, ScanLine, Server, Stethoscope } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "../components/ui/Button";
import { Skeleton } from "../components/ui/Skeleton";
import { env } from "../config/env";
import { DiseaseCard } from "../features/disease-library/DiseaseCard";
import { LazyLeafInspector } from "../features/leaf-inspector/LazyLeafInspector";
import { useDiseases } from "../hooks/useDiseases";

const steps = [
  { icon: Camera, title: "Tải hoặc chụp ảnh lá", description: "Chọn một lá rõ nét trong ảnh JPEG, PNG hoặc WebP. Giữ lá ở giữa khung hình." },
  { icon: Cpu, title: "Phân tích ảnh", description: "Hệ thống kiểm tra ảnh và chuẩn hóa kết quả để bạn có thể xem lớp dự đoán và độ tin cậy." },
  { icon: Stethoscope, title: "Đọc kết quả", description: "Xem các khả năng hàng đầu, hướng dẫn chụp lại khi tín hiệu yếu và kiến thức có nguồn." },
];

const architecture = [
  { icon: Layers, title: "React Frontend", description: "Chọn ảnh, xem trước, đọc báo cáo và tra cứu thư viện trên điện thoại hoặc máy tính." },
  { icon: Server, title: "ASP.NET Core API", description: "Kiểm tra ảnh và điều phối nhận diện. Supabase được dùng cho dữ liệu và xác thực khi kết nối." },
  { icon: Cpu, title: "FastAPI AI Service", description: "Dịch vụ suy luận độc lập dành cho model YOLO do chủ dự án huấn luyện và đánh giá." },
];

export function HomePage() {
  const catalog = useDiseases();
  return (
    <div className="space-y-14 pb-14 sm:space-y-18 sm:pb-18">
      <section className="border-b border-line bg-white">
        <div className="shell grid items-center gap-9 py-10 sm:py-14 lg:grid-cols-2 lg:gap-12 lg:py-16">
          <div className="space-y-5">
            <p className="inline-flex items-center gap-2 rounded-md border border-green-200 bg-mist px-2.5 py-1 text-xs font-semibold text-forest"><Leaf className="size-3.5" aria-hidden="true" />Hệ thống AI hỗ trợ canh tác cà chua</p>
            <h1 className="text-[30px] leading-[1.18] font-bold tracking-tight sm:text-[38px] lg:text-[42px]">Nhận diện sớm bệnh trên lá cà chua với trí tuệ nhân tạo</h1>
            <p className="text-base leading-7 text-secondary">Kiểm tra nhanh dấu hiệu trên lá cà chua qua ảnh. Xem độ tin cậy của từng dự đoán và đối chiếu triệu chứng trong thư viện có nguồn tham khảo.</p>
            <div className="flex flex-col gap-3 pt-1 sm:flex-row">
              <Button asChild size="lg"><Link to="/nhan-dien"><ScanLine />Bắt đầu nhận diện</Link></Button>
              <Button asChild size="lg" variant="secondary"><Link to="/thu-vien-benh"><BookOpen />Xem thư viện bệnh</Link></Button>
            </div>
            <p className="flex items-start gap-2 text-sm leading-6 text-muted"><Info className="mt-1 size-4 shrink-0" aria-hidden="true" />{env.mode === "mock" ? "Giao diện đang chạy mô phỏng. Model thật đang được đánh giá." : "Chế độ API dùng kết quả từ máy chủ. Mỗi báo cáo cho biết model và chế độ đã xử lý ảnh."}</p>
          </div>
          <LazyLeafInspector compact />
        </div>
      </section>

      <section className="shell">
        <h2 className="section-title">Quy trình nhận diện 3 bước</h2>
        <p className="mt-2 max-w-2xl leading-7 text-secondary">Từ một ảnh lá đến báo cáo bạn có thể đọc ngay tại vườn.</p>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {steps.map(({ icon: Icon, title, description }) => (
            <article key={title} className="panel p-5">
              <span className="icon-tile"><Icon className="size-5" aria-hidden="true" /></span>
              <h3 className="mt-4 font-bold">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-secondary">{description}</p>
            </article>
          ))}
        </div>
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
          <p className="mt-2 leading-7 text-secondary">Từ giao diện nhận ảnh đến API nghiệp vụ và dịch vụ nhận diện.</p>
          <div className="mt-5 grid gap-5 border-t border-line pt-5 sm:grid-cols-3">
            {architecture.map(({ icon: Icon, title, description }) => (
              <article key={title}><span className="icon-tile"><Icon className="size-5" aria-hidden="true" /></span><h3 className="mt-3 text-sm font-bold">{title}</h3><p className="mt-1.5 text-sm leading-6 text-secondary">{description}</p></article>
            ))}
          </div>
        </div>
      </section>

      <section className="shell">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-green-200 bg-mist px-5 py-6 sm:px-7">
          <div><h2 className="section-title">Bạn có ảnh lá cần kiểm tra?</h2><p className="mt-2 text-sm text-secondary">Có thể thử ngay trên trình duyệt mà không cần đăng nhập.</p></div>
          <Button asChild><Link to="/nhan-dien"><ScanLine />Kiểm tra ảnh lá</Link></Button>
        </div>
      </section>
    </div>
  );
}
