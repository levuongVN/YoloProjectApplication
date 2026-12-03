import { Sprout } from "lucide-react";
import { Link } from "react-router-dom";

export function NotFoundPage() {
  return <div className="shell grid min-h-[62vh] place-items-center py-20 text-center"><div><Sprout className="mx-auto size-16 text-leaf" /><p className="section-kicker mt-6">404 · Lạc vườn rồi</p><h1 className="mt-3 font-display text-5xl font-semibold text-forest">Không tìm thấy trang này.</h1><p className="mt-4 text-muted">Lối về trang chủ vẫn ở ngay đây.</p><Link to="/" className="focus-ring mt-7 inline-flex min-h-12 items-center rounded-full bg-forest px-6 font-semibold text-white">Về trang chủ</Link></div></div>;
}

