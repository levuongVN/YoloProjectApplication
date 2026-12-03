import { AnimatePresence, MotionConfig, motion, useReducedMotion } from "motion/react";
import { lazy, Suspense, useEffect, useState } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import { Footer } from "./components/layout/Footer";
import { Header } from "./components/layout/Header";
import { HomePage } from "./pages/HomePage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { Toaster } from "./components/ui/Toaster";
import type { PredictionSession } from "./types/prediction";

const DetectPage = lazy(() => import("./pages/DetectPage").then((module) => ({ default: module.DetectPage })));
const ResultPage = lazy(() => import("./pages/ResultPage").then((module) => ({ default: module.ResultPage })));
const LibraryPage = lazy(() => import("./pages/LibraryPage").then((module) => ({ default: module.LibraryPage })));

export default function App() {
  const location = useLocation();
  const reducedMotion = useReducedMotion();
  const [session, setSession] = useState<PredictionSession | null>(null);

  useEffect(() => {
    if (!location.hash) window.scrollTo({ top: 0, behavior: "instant" });
  }, [location.pathname, location.hash]);

  useEffect(() => {
    if (location.pathname === "/ket-qua") return () => setSession(null);
  }, [location.pathname]);

  return (
    <MotionConfig reducedMotion="user" transition={reducedMotion ? { duration: 0 } : undefined}>
    <div className="flex min-h-screen flex-col bg-paper text-ink">
      <a href="#main" className="skip-link">Bỏ qua điều hướng</a>
      <Header />
      <AnimatePresence mode="wait">
        <motion.main id="main" className="min-w-0 flex-1" tabIndex={-1} key={location.pathname} initial={reducedMotion ? false : { opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: reducedMotion ? 0 : 0.18 }}>
          <Suspense fallback={<p role="status" className="shell py-10 text-secondary">Đang tải trang…</p>}>
            <Routes location={location}>
              <Route path="/" element={<HomePage />} />
              <Route path="/nhan-dien" element={<DetectPage onComplete={setSession} />} />
              <Route path="/ket-qua" element={<ResultPage session={session} />} />
              <Route path="/thu-vien-benh" element={<LibraryPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </motion.main>
      </AnimatePresence>
      <Footer />
      <Toaster />
    </div>
    </MotionConfig>
  );
}
