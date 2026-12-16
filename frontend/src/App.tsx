import { LazyMotion, MotionConfig, useReducedMotion } from "motion/react";
import * as m from "motion/react-m";
import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import { Footer } from "./components/layout/Footer";
import { Header } from "./components/layout/Header";
import { HomePage } from "./pages/HomePage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { Toaster } from "./components/ui/Toaster";
import { useAuth } from "./features/auth/authContext";
import type { PredictionSession } from "./types/prediction";

const animationFeatures = () => import("./lib/motionFeatures").then((module) => module.default);

const DetectPage = lazy(() => import("./pages/DetectPage").then((module) => ({ default: module.DetectPage })));
const ResultPage = lazy(() => import("./pages/ResultPage").then((module) => ({ default: module.ResultPage })));
const LibraryPage = lazy(() => import("./pages/LibraryPage").then((module) => ({ default: module.LibraryPage })));
const AuthPage = lazy(() => import("./features/auth/AuthPages").then((module) => ({ default: module.AuthPage })));
const ProtectedRoute = lazy(() => import("./features/auth/AuthPages").then((module) => ({ default: module.ProtectedRoute })));
const ProfilePage = lazy(() => import("./features/auth/ProfilePage").then((module) => ({ default: module.ProfilePage })));
const HistoryPage = lazy(() => import("./pages/HistoryPage").then((module) => ({ default: module.HistoryPage })));
const HistoryDetailPage = lazy(() => import("./pages/HistoryPage").then((module) => ({ default: module.HistoryDetailPage })));

const ModelPage = lazy(() => import("./pages/ModelPage").then((module) => ({ default: module.ModelPage })));
const GuidePage = lazy(() => import("./pages/InformationPages").then((module) => ({ default: module.GuidePage })));
const AboutPage = lazy(() => import("./pages/InformationPages").then((module) => ({ default: module.AboutPage })));
const PrivacyPage = lazy(() => import("./pages/InformationPages").then((module) => ({ default: module.PrivacyPage })));

const AdminModule = lazy(() => import("./features/admin/AdminModule").then((module) => ({ default: module.AdminModule })));

export default function App() {
  const location = useLocation();
  const admin = /^\/admin(?:\/|$)/.test(location.pathname);
  const reducedMotion = useReducedMotion();
  const [session, setSession] = useState<PredictionSession | null>(null);
  const { session: account, loading: accountLoading } = useAuth();
  const heldForLogin = location.state?.from === "/ket-qua" &&
    ["/dang-nhap", "/dang-ky", "/quen-mat-khau"].includes(location.pathname);
  const retainPrediction = location.pathname === "/ket-qua" || heldForLogin;
  const accessible = session && (!session.owner || session.owner === account?.user.id) ? session : null;
  if (session?.owner && !accountLoading && session.owner !== account?.user.id) setSession(null);
  const main = useRef<HTMLElement>(null);
  const previousPath = useRef(location.pathname);

  useLayoutEffect(() => {
    if (previousPath.current === location.pathname) return;
    previousPath.current = location.pathname;
    if (location.hash) return;
    main.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [location.pathname, location.hash]);

  useEffect(() => {
    const restoration = window.history.scrollRestoration;
    window.history.scrollRestoration = "manual";
    return () => { window.history.scrollRestoration = restoration; };
  }, []);

  useEffect(() => {
    if (retainPrediction) return () => setSession(null);
  }, [retainPrediction]);

  return (
    <MotionConfig reducedMotion="user" transition={reducedMotion ? { duration: 0 } : undefined}>
    <LazyMotion features={animationFeatures} strict>
    <div className="flex min-h-screen flex-col bg-paper text-ink">
      <a href="#main" className="skip-link">Bỏ qua điều hướng</a>
      {!admin && <Header />}
      <main id="main" ref={main} className="min-w-0 flex-1" tabIndex={-1}>
        <m.div key={admin ? "/admin" : location.pathname} initial={reducedMotion ? false : { opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reducedMotion ? 0 : 0.18 }}>
          <Suspense fallback={<p role="status" className="shell py-10 text-secondary">Đang tải trang…</p>}>
            <Routes location={location}>
              <Route path="/" element={<HomePage />} />
              <Route path="/nhan-dien" element={<DetectPage onComplete={setSession} />} />
              <Route path="/ket-qua" element={<ResultPage session={accessible}
                onDraftChange={(draft) => setSession((current) => current && { ...current, draft })}
                onClaim={(owner) => setSession((current) => current && current.intent === session?.intent ? { ...current, owner } : current)} />} />
              <Route path="/thu-vien-benh" element={<LibraryPage />} />
              <Route path="/ve-mo-hinh" element={<ModelPage />} />
              <Route path="/huong-dan" element={<GuidePage />} />
              <Route path="/gioi-thieu" element={<AboutPage />} />
              <Route path="/quyen-rieng-tu" element={<PrivacyPage />} />
              <Route path="/dang-nhap" element={<AuthPage mode="login" />} />
              <Route path="/dang-ky" element={<AuthPage mode="register" />} />
              <Route path="/quen-mat-khau" element={<AuthPage mode="forgot" />} />
              <Route path="/dat-lai-mat-khau" element={<AuthPage mode="reset" />} />
              <Route path="/xac-nhan-email" element={<AuthPage mode="confirm" />} />
              <Route element={<ProtectedRoute />}>
                <Route path="/ho-so" element={<ProfilePage key={account?.user.id} />} />
                <Route path="/lich-su" element={<HistoryPage key={account?.user.id} />} />
                <Route path="/lich-su/:id" element={<HistoryDetailPage key={account?.user.id} />} />
              </Route>
              <Route path="/admin/*" element={<AdminModule />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </m.div>
      </main>
      {!admin && <Footer />}
      <Toaster />
    </div>
    </LazyMotion>
    </MotionConfig>
  );
}
