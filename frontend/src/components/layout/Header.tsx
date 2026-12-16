import { Menu, X } from "lucide-react";
import { lazy, Suspense, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { env } from "../../config/env";
import { cn } from "../../lib/utils";
import { Button } from "../ui/Button";
import { MockBadge } from "../ui/MockBadge";
import { Brand } from "./Brand";
import { useAuth } from "../../features/auth/authContext";
import { authConfigured } from "../../features/auth/supabase";

const AccountMenu = lazy(() => import("../../features/auth/AccountMenu").then((module) => ({ default: module.AccountMenu })));

const links = [
  { to: "/", label: "Trang chủ" },
  { to: "/nhan-dien", label: "Nhận diện bệnh" },
  { to: "/thu-vien-benh", label: "Thư viện bệnh" },
  { to: "/ve-mo-hinh", label: "Giới thiệu AI" },
  { to: "/huong-dan", label: "Hướng dẫn" },
];

export function Header() {
  const location = useLocation();
  const { session, loading } = useAuth();
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const navItems = links.map(({ to, label }) => {
    const resultActive = location.pathname === "/ket-qua" && to === "/nhan-dien";
    return (
      <NavLink key={to} to={to} end aria-current={resultActive ? "step" : undefined} onClick={() => setOpen(false)}
        className={({ isActive }) => cn("rounded-lg px-3.5 py-2.5 text-sm md:px-2 lg:px-3.5 font-semibold transition-colors",
          isActive || resultActive ? "bg-mist text-forest" : "text-secondary hover:bg-paper hover:text-ink")}>
        {label}
      </NavLink>
    );
  });
  return (
    <header className="sticky top-0 z-40 border-b border-green-950/10 bg-white/95 shadow-[0_2px_12px_#12331c08] backdrop-blur-sm" onKeyDown={(event) => {
      if (event.key === "Escape" && open) {
        setOpen(false);
        toggle.current?.focus();
      }
    }}>
      <div className="shell flex h-16 items-center justify-between gap-3">
        <Link to="/" aria-label="TomatoCare AI - Trang chủ" onClick={() => setOpen(false)}><Brand /></Link>
        <nav aria-label="Điều hướng chính" className="hidden items-center gap-1 md:flex">{navItems}</nav>
        <div className="flex items-center gap-3">
          {env.mode === "mock" && <div className="hidden sm:block"><MockBadge compact /></div>}
          {authConfigured ? <Suspense fallback={null}><AccountMenu /></Suspense>
            : <span className="hidden text-xs text-muted lg:inline">Đăng nhập · Sắp có</span>}
          <Button ref={toggle} type="button" variant="ghost" size="icon" className="md:hidden"
            aria-label={open ? "Đóng menu" : "Mở menu"} aria-controls="mobile-nav" aria-expanded={open} onClick={() => setOpen((current) => !current)}>
            {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          </Button>
        </div>
      </div>
      <div id="mobile-nav" hidden={!open} className="max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-line md:hidden">
        <nav aria-label="Điều hướng di động" className="shell flex flex-col gap-1 py-3">{navItems}</nav>
        {authConfigured && !session && !loading && <div className="shell flex flex-wrap gap-2 pb-3">
          <Button asChild onClick={() => setOpen(false)}><Link to="/dang-nhap">Đăng nhập</Link></Button>
          <Button asChild variant="secondary" onClick={() => setOpen(false)}><Link to="/dang-ky">Đăng ký</Link></Button>
        </div>}
        {env.mode === "mock" && <div className="shell pb-3"><MockBadge /></div>}
      </div>
    </header>
  );
}
