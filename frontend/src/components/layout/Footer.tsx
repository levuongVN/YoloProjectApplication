import { Leaf, Mail, Sprout } from "lucide-react";
import { Link } from "react-router-dom";

export function Footer() {
  return (
    <footer className="mt-24 border-t border-forest/10 bg-[#123d2c] text-white">
      <div className="shell grid gap-10 py-14 md:grid-cols-[1.5fr_1fr_1fr]">
        <div>
          <div className="mb-4 flex items-center gap-2"><Sprout className="text-sage" /><span className="font-display text-xl font-bold">TomatoCare AI</span></div>
          <p className="max-w-md text-sm leading-7 text-white/70">Công cụ hỗ trợ quan sát sức khỏe lá cà chua. Kết quả chỉ mang tính tham khảo, không thay thế tư vấn của chuyên gia nông nghiệp.</p>
        </div>
        <div>
          <p className="mb-4 text-sm font-semibold uppercase tracking-[.14em] text-sage">Khám phá</p>
          <div className="flex flex-col gap-3 text-sm text-white/70"><Link to="/nhan-dien">Nhận diện bệnh</Link><a href="/#quy-trinh">Quy trình</a><a href="/#benh">Bệnh thường gặp</a></div>
        </div>
        <div>
          <p className="mb-4 text-sm font-semibold uppercase tracking-[.14em] text-sage">Đồ án tốt nghiệp</p>
          <p className="flex items-start gap-2 text-sm leading-6 text-white/70"><Leaf className="mt-1 size-4 shrink-0" />Ứng dụng AI hỗ trợ nhận diện bệnh trên lá cà chua.</p>
          <p className="mt-3 flex items-center gap-2 text-sm text-white/70"><Mail className="size-4" />Liên hệ đang cập nhật</p>
        </div>
      </div>
      <div className="border-t border-white/10 py-5 text-center text-xs text-white/50">© 2026 TomatoCare AI · Xây dựng có trách nhiệm với dữ liệu nông nghiệp</div>
    </footer>
  );
}

