import { motion, useReducedMotion } from "motion/react";
import { ArrowDown, Camera, CheckCircle2, Microscope, ScanLine, ShieldCheck, Sparkles, Upload, Wheat } from "lucide-react";
import { Link } from "react-router-dom";
import { PlantIllustration } from "../components/home/PlantIllustration";
import { MockBadge } from "../components/ui/MockBadge";
import { env } from "../config/env";

const steps = [
  { icon: Camera, eyebrow: "Ghi nhận", title: "Chụp lá rõ nét", description: "Đặt lá trong ánh sáng tự nhiên, lấy nét cả mặt lá và tránh nền quá rối." },
  { icon: ScanLine, eyebrow: "Phân tích", title: "AI quan sát dấu hiệu", description: "Ảnh được kiểm tra an toàn và chuyển đến model nhận diện qua backend." },
  { icon: CheckCircle2, eyebrow: "Tham khảo", title: "Đọc kết quả có nguồn", description: "Xem độ tin cậy, triệu chứng và biện pháp đã được biên tập trong thư viện." },
];

const diseases = [
  { vi: "Sương mai", en: "Late blight", color: "bg-[#dfe8d5]", mark: "Đốm nâu ẩm lan nhanh" },
  { vi: "Đốm vòng", en: "Early blight", color: "bg-[#f1e3c7]", mark: "Vòng đồng tâm trên lá già" },
  { vi: "Đốm lá Septoria", en: "Septoria leaf spot", color: "bg-[#e2e7d8]", mark: "Nhiều đốm nhỏ viền sẫm" },
  { vi: "Lá khỏe", en: "Healthy", color: "bg-[#dcebd8]", mark: "Không thấy dấu hiệu rõ" },
];

export function HomePage() {
  const reducedMotion = useReducedMotion();
  return (
    <>
      <section className="hero-grid overflow-hidden border-b border-forest/8">
        <div className="shell grid min-h-[calc(100vh-72px)] items-center gap-12 py-16 lg:grid-cols-[1.03fr_.97fr] lg:py-20">
          <motion.div initial={reducedMotion ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .5 }}>
            {env.mode === "mock" && <MockBadge compact />}
            <p className="mt-7 text-sm font-bold uppercase tracking-[.18em] text-leaf">Nhìn sớm · Hiểu đúng · Chăm cây tốt hơn</p>
            <h1 className="mt-4 max-w-3xl font-display text-[clamp(3.2rem,7vw,6.6rem)] font-semibold leading-[.92] tracking-[-.055em] text-forest">
              Mỗi chiếc lá<br /><span className="text-alert">đều có tín hiệu.</span>
            </h1>
            <p className="mt-7 max-w-xl text-lg leading-8 text-muted">TomatoCare AI giúp bạn quan sát dấu hiệu bệnh trên lá cà chua qua ảnh — nhanh, dễ hiểu và luôn minh bạch về mức độ tin cậy.</p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link to="/nhan-dien" className="focus-ring inline-flex min-h-13 items-center justify-center gap-2 rounded-full bg-forest px-7 text-base font-semibold text-white shadow-[0_14px_35px_rgba(23,77,54,.2)] transition hover:-translate-y-1 hover:bg-[#103e2b]"><Upload className="size-5" />Tải ảnh để kiểm tra</Link>
              <a href="#quy-trinh" className="focus-ring inline-flex min-h-13 items-center justify-center gap-2 rounded-full border border-forest/18 bg-white px-7 text-base font-semibold text-forest transition hover:-translate-y-1 hover:border-forest/40"><ArrowDown className="size-5" />Xem cách hoạt động</a>
            </div>
            <div className="mt-10 flex flex-wrap gap-x-7 gap-y-3 text-sm text-muted">
              <span className="flex items-center gap-2"><ShieldCheck className="size-4 text-leaf" />Không lưu ảnh khách mặc định</span>
              <span className="flex items-center gap-2"><Microscope className="size-4 text-leaf" />Sẵn sàng tích hợp model của bạn</span>
            </div>
          </motion.div>
          <motion.div initial={reducedMotion ? false : { opacity: 0, scale: .97 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: .55, delay: .12 }}><PlantIllustration /></motion.div>
        </div>
      </section>

      <section id="quy-trinh" className="shell scroll-mt-24 py-24">
        <div className="grid gap-8 lg:grid-cols-[.75fr_1.25fr]">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <p className="section-kicker">Quy trình rõ ràng</p>
            <h2 className="section-title mt-4">Ba bước từ<br />chiếc lá đến<br />thông tin hữu ích.</h2>
            <p className="mt-6 max-w-md leading-7 text-muted">Thiết kế để người trồng có thể sử dụng ngay ngoài vườn, đồng thời giữ ranh giới rõ giữa gợi ý của máy và quyết định chuyên môn.</p>
          </div>
          <div className="divide-y divide-forest/12 border-y border-forest/12">
            {steps.map((step, index) => (
              <article key={step.title} className="group grid gap-5 py-9 sm:grid-cols-[76px_1fr]">
                <div className="grid size-15 place-items-center rounded-2xl bg-forest text-white transition group-hover:-rotate-3 group-hover:scale-105"><step.icon className="size-7" /></div>
                <div><p className="text-xs font-bold uppercase tracking-[.16em] text-leaf">{step.eyebrow} · 0{index + 1}</p><h3 className="mt-2 font-display text-3xl font-semibold text-forest">{step.title}</h3><p className="mt-3 max-w-xl leading-7 text-muted">{step.description}</p></div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="benh" className="scroll-mt-24 bg-mist py-24">
        <div className="shell">
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div><p className="section-kicker">Thư viện đang xây dựng</p><h2 className="section-title mt-4">Những dấu hiệu<br />cần được chú ý.</h2></div>
            <p className="max-w-md leading-7 text-muted">Danh sách class sẽ được đọc từ model thật. Các mục dưới đây chỉ minh họa cấu trúc nội dung, không phải danh sách chính thức.</p>
          </div>
          <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {diseases.map((disease, index) => (
              <article key={disease.en} className="disease-card group">
                <div className={`relative aspect-[5/4] overflow-hidden rounded-[1.4rem] ${disease.color}`}>
                  <div className="leaf-silhouette" style={{ transform: `rotate(${index * 13 - 18}deg)` }} />
                  <div className="absolute left-4 top-4 rounded-full bg-white/80 px-3 py-1 text-xs font-semibold text-forest backdrop-blur">Minh họa</div>
                </div>
                <p className="mt-5 text-xs font-semibold uppercase tracking-[.14em] text-muted">{disease.en}</p>
                <h3 className="mt-1 font-display text-2xl font-semibold text-forest">{disease.vi}</h3>
                <p className="mt-2 text-sm text-muted">{disease.mark}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="shell py-24">
        <div className="relative overflow-hidden rounded-[2.2rem] bg-forest px-7 py-14 text-white md:px-14 lg:grid lg:grid-cols-[1.15fr_.85fr] lg:items-center lg:px-18 lg:py-18">
          <div className="relative z-10"><p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[.16em] text-sage"><Sparkles className="size-4" />Công nghệ có trách nhiệm</p><h2 className="mt-5 max-w-2xl font-display text-4xl font-semibold leading-tight md:text-6xl">AI đưa ra tín hiệu.<br />Bạn giữ quyền quyết định.</h2><p className="mt-6 max-w-xl leading-7 text-white/70">Mỗi kết quả sẽ hiển thị model, thời gian xử lý và độ tin cậy thực tế. Khi tín hiệu yếu, hệ thống chủ động đề nghị chụp lại thay vì khẳng định quá mức.</p></div>
          <div className="relative mt-10 grid place-items-center lg:mt-0"><div className="grid size-56 place-items-center rounded-full border border-white/20 bg-white/6"><div className="grid size-36 place-items-center rounded-full border border-sage/50"><Wheat className="size-16 text-sage" /></div></div></div>
        </div>
      </section>
    </>
  );
}

