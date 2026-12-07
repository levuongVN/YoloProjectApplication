import { lazy, Suspense, useEffect, useState } from "react";
import { Link, Navigate, NavLink, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { Dialog } from "radix-ui";
import { Activity, ArrowUpRight, BookOpen, Cpu, LayoutDashboard, Leaf, Menu, MessageSquare, PanelLeftClose, PanelLeftOpen, ShieldAlert, Users } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { DialogFrame } from "../../components/ui/DialogFrame";
import { AccountMenu } from "../auth/AccountMenu";
import { useAuth } from "../auth/authContext";
import { useProfile } from "../auth/useProfile";
import { useQueryClient } from "@tanstack/react-query";
import { State } from "./AdminCommon";
import { system, useAdmin } from "./adminApi";
import { AdminDiseases } from "./AdminDiseases";
import { AdminFeedbackPage, AdminUsers } from "./AdminLists";
import { ModelsPage, SystemPage } from "./AdminModels";

const DashboardPage = lazy(() => import("./DashboardPage").then((module) => ({ default: module.DashboardPage })));

const links = [
  { path: "/admin", title: "Tổng quan", icon: LayoutDashboard },
  { path: "/admin/diseases", title: "Danh mục bệnh", icon: BookOpen },
  { path: "/admin/users", title: "Người dùng", icon: Users },
  { path: "/admin/feedbacks", title: "Phản hồi nhận diện", icon: MessageSquare },
  { path: "/admin/models", title: "Mô hình AI", icon: Cpu },
  { path: "/admin/system", title: "Trạng thái hệ thống", icon: Activity },
];

function AdminGate() {
  const { session, loading } = useAuth();
  const profile = useProfile(true);
  const location = useLocation();
  const cache = useQueryClient();
  const owner = session?.user.id;
  const allowed = profile.data?.role === "admin" && !profile.isError;
  useEffect(() => {
    if (owner && !allowed) {
      const queryKey = ["private", owner, "admin"];
      void cache.cancelQueries({ queryKey });
      cache.removeQueries({ queryKey });
    }
  }, [allowed, cache, owner]);
  if (loading) return <p className="shell py-12" role="status">Đang xác minh phiên…</p>;
  if (!session) return <Navigate to="/dang-nhap" state={{ from: location.pathname }} replace />;
  if (profile.isFetching && !profile.isFetchedAfterMount) return <p className="shell py-12" role="status">Đang xác minh quyền quản trị…</p>;
  return <State query={profile}>{allowed ? <Outlet /> : <section className="shell max-w-xl py-24">
    <div className="panel space-y-4 p-8 text-center">
      <ShieldAlert className="mx-auto size-9 text-forest" aria-hidden="true" />
      <h1 className="page-title">403 · Khu vực quản trị</h1>
      <p className="text-secondary">Tài khoản này cần quyền quản trị để mở trang.</p>
      <Button asChild><Link to="/">Về trang chủ</Link></Button>
    </div>
  </section>}</State>;
}

function Navigation({ compact = false, close }: { compact?: boolean; close?: () => void }) {
  return <nav aria-label="Điều hướng quản trị" className="space-y-1">
    {links.map(({ path, title, icon: Icon }) => <NavLink key={path} to={path} end onClick={close}
      title={compact ? title : undefined} aria-label={title}
      className={({ isActive }) => `flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold ${compact ? "justify-center" : ""} ${isActive ? "bg-mist text-forest" : "text-secondary hover:bg-paper"}`}>
      <Icon aria-hidden="true" className="size-5 shrink-0" />{!compact && title}
    </NavLink>)}
    <Link to="/" onClick={close} aria-label="Về website" title="Về website"
      className={`mt-4 flex min-h-11 items-center gap-3 border-t border-line px-3 text-sm font-semibold text-secondary ${compact ? "justify-center" : ""}`}>
      <ArrowUpRight className="size-5 shrink-0" aria-hidden="true" />{!compact && "Về website"}
    </Link>
  </nav>;
}

function AdminLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const { pathname } = useLocation();
  const health = useAdmin("system", system, { probe: false });
  const status = health.data?.prediction;
  return <div className={`mx-auto grid min-h-screen max-w-[1800px] bg-paper ${collapsed ? "lg:grid-cols-[76px_minmax(0,1fr)]" : "lg:grid-cols-[242px_minmax(0,1fr)]"}`}>
    <aside className="sticky top-0 hidden h-dvh overflow-y-auto border-r border-line bg-white p-3 lg:block">
      <Link to="/admin" className="mb-6 flex h-11 items-center gap-2 px-2 text-forest" aria-label="TomatoCare quản trị">
        <Leaf className="size-6 shrink-0" aria-hidden="true" />{!collapsed && <strong>TomatoCare AI</strong>}
      </Link>
      <Navigation compact={collapsed} />
    </aside>
    <div className="min-w-0">
      <header className="sticky top-0 z-20 flex min-h-16 flex-wrap items-center gap-2 border-b border-line bg-white px-3 py-2 sm:px-6">
        <Dialog.Root open={drawer} onOpenChange={setDrawer}>
          <Dialog.Trigger asChild><Button className="lg:hidden" variant="ghost" size="icon" aria-label="Mở điều hướng quản trị"><Menu /></Button></Dialog.Trigger>
          <DialogFrame side="left" title="Quản trị TomatoCare" description="Chọn khu vực quản trị."><div className="p-3"><Navigation close={() => setDrawer(false)} /></div></DialogFrame>
        </Dialog.Root>
        <Button className="hidden lg:inline-flex" type="button" variant="ghost" size="icon" aria-expanded={!collapsed}
          aria-label={collapsed ? "Mở rộng thanh điều hướng" : "Thu gọn thanh điều hướng"} onClick={() => setCollapsed(!collapsed)}>
          {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
        </Button>
        <nav aria-label="Đường dẫn" className="flex min-w-0 flex-1 flex-wrap items-center gap-1 text-xs text-secondary sm:text-sm">
          <Link to="/admin">Quản trị</Link><span aria-hidden="true">/</span>
          <span aria-current="page" className="font-semibold text-ink">{links.find((link) => link.path === pathname)?.title ?? "Quản trị"}</span>
        </nav>
        <Link to="/admin/system" className={`rounded-full border border-line px-2 py-1 text-xs font-semibold ${status?.modelReady ? "bg-mist text-forest" : "text-secondary"}`}>
          {status?.modelReady ? "AI sẵn sàng" : status ? "AI chưa sẵn sàng" : "Trạng thái AI"}
        </Link>
        <AccountMenu />
      </header>
      <div className="mx-auto w-full max-w-[1480px] space-y-5 p-3 sm:p-6 lg:p-8"><Suspense fallback={<p role="status">Đang tải trang…</p>}><Outlet /></Suspense></div>
    </div>
  </div>;
}

export function AdminModule() {
  return <Routes><Route element={<AdminGate />}><Route element={<AdminLayout />}>
    <Route index element={<DashboardPage />} />
    <Route path="diseases" element={<AdminDiseases />} />
    <Route path="users" element={<AdminUsers />} />
    <Route path="feedbacks" element={<AdminFeedbackPage />} />
    <Route path="models" element={<ModelsPage />} />
    <Route path="system" element={<SystemPage />} />
    <Route path="*" element={<Navigate to="/admin" replace />} />
  </Route></Route></Routes>;
}
