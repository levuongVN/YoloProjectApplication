import { AnimatePresence, MotionConfig, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import { Footer } from "./components/layout/Footer";
import { Header } from "./components/layout/Header";
import { DetectPage } from "./pages/DetectPage";
import { HomePage } from "./pages/HomePage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { ResultPage } from "./pages/ResultPage";
import { Toaster } from "./components/ui/Toaster";
import type { PredictionSession } from "./types/prediction";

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
    <div className="min-h-screen bg-paper text-ink">
      <a href="#main" className="skip-link">Bỏ qua điều hướng</a>
      <Header />
      <AnimatePresence mode="wait">
        <motion.main id="main" tabIndex={-1} key={location.pathname} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: reducedMotion ? 0 : 0.24 }}>
          <Routes location={location}>
            <Route path="/" element={<HomePage />} />
            <Route path="/nhan-dien" element={<DetectPage onComplete={setSession} />} />
            <Route path="/ket-qua" element={<ResultPage session={session} />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </motion.main>
      </AnimatePresence>
      <Footer />
      <Toaster />
    </div>
    </MotionConfig>
  );
}
