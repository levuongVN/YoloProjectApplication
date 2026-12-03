import { Link } from "react-router-dom";
import { Brand } from "./Brand";

export function Footer() {
  return (
    <footer className="border-t border-line bg-white">
      <div className="shell flex flex-col gap-4 py-7 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3"><Link to="/" className="text-ink"><Brand subtitle={false} /></Link><span>Đồ án tốt nghiệp đại học</span></div>
        <nav aria-label="Liên kết chân trang" className="flex flex-wrap gap-4 font-medium text-secondary">
          <Link to="/nhan-dien" className="hover:text-forest">Nhận diện bệnh</Link>
          <Link to="/thu-vien-benh" className="hover:text-forest">Thư viện bệnh</Link>
        </nav>
      </div>
    </footer>
  );
}
