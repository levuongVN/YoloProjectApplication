import { Menu, Sprout, X } from "lucide-react";
import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { cn } from "../../lib/utils";
import { Button } from "../ui/Button";

const links = [
  { to: "/", label: "Trang chủ" },
  { to: "/nhan-dien", label: "Nhận diện" },
  { to: "/#quy-trinh", label: "Cách hoạt động" },
  { to: "/#benh", label: "Thư viện bệnh" },
];

export function Header() {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-50 border-b border-forest/8 bg-paper/90 backdrop-blur-md">
      <div className="shell flex h-18 items-center justify-between">
        <Link to="/" className="focus-ring flex items-center gap-2 rounded-lg" aria-label="TomatoCare AI - Trang chủ">
          <span className="grid size-9 place-items-center rounded-full bg-forest text-white"><Sprout className="size-5" /></span>
          <span className="font-display text-xl font-bold tracking-[-.02em] text-forest">TomatoCare <em className="font-sans text-sm not-italic text-leaf">AI</em></span>
        </Link>
        <nav className="hidden items-center gap-1 md:flex" aria-label="Điều hướng chính">
          {links.map((link) => link.to.includes("#") ? (
            <a key={link.to} href={link.to} className="focus-ring rounded-full px-4 py-2 text-sm font-medium text-muted hover:text-forest">{link.label}</a>
          ) : (
            <NavLink key={link.to} to={link.to} className={({ isActive }) => cn("focus-ring rounded-full px-4 py-2 text-sm font-medium", isActive ? "bg-forest/8 text-forest" : "text-muted hover:text-forest")}>{link.label}</NavLink>
          ))}
        </nav>
        <div className="hidden items-center gap-2 md:flex">
          <span className="px-3 text-sm text-muted">Đăng nhập · Sắp có</span>
          <Link to="/nhan-dien" className="focus-ring inline-flex min-h-11 items-center rounded-full bg-forest px-5 text-sm font-semibold text-white hover:bg-[#103e2b]">Kiểm tra lá ngay</Link>
        </div>
        <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setOpen((value) => !value)} aria-label={open ? "Đóng menu" : "Mở menu"} aria-expanded={open}>
          {open ? <X /> : <Menu />}
        </Button>
      </div>
      {open && (
        <nav className="border-t border-forest/8 bg-paper px-5 py-4 md:hidden" aria-label="Điều hướng di động">
          <div className="mx-auto flex max-w-xl flex-col gap-1">
            {links.map((link) => <a key={link.to} href={link.to} onClick={() => setOpen(false)} className="rounded-xl px-4 py-3 font-medium text-ink hover:bg-forest/7">{link.label}</a>)}
            <Link to="/nhan-dien" onClick={() => setOpen(false)} className="mt-2 rounded-full bg-forest px-5 py-3 text-center font-semibold text-white">Kiểm tra lá ngay</Link>
          </div>
        </nav>
      )}
    </header>
  );
}

