import { FileImage, RefreshCw } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { Link } from "react-router-dom";
import { Button } from "../components/ui/Button";
import { DiseaseKnowledgeTabs } from "../components/ui/DiseaseKnowledgeTabs";
import { MockBadge } from "../components/ui/MockBadge";
import { FeedbackDraft } from "../features/prediction/FeedbackDraft";
import { PredictionSummary, TopPredictions } from "../features/prediction/PredictionSummary";
import { ResultImageViewer, ResultMetadata } from "../features/prediction/ResultImageViewer";
import type { PredictionSession } from "../types/prediction";

const desktopQuery = "(min-width: 64rem)";

function subscribeToDesktopLayout(notify: () => void) {
  const media = window.matchMedia(desktopQuery);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
}

function isDesktopLayout() {
  return window.matchMedia(desktopQuery).matches;
}

export function ResultPage({ session }: { session: PredictionSession | null }) {
  if (!session) {
    return (
      <section className="workbench py-12">
        <div className="panel space-y-4 px-5 py-10 text-center">
          <span className="icon-tile mx-auto"><FileImage className="size-5" aria-hidden="true" /></span>
          <h1 className="page-title">Chưa có kết quả nhận diện</h1>
          <p className="text-sm leading-6 text-secondary">Chọn ảnh để bắt đầu. Tải lại trang sẽ kết thúc phiên nhận diện.</p>
          <Button asChild><Link to="/nhan-dien">Quay lại trang nhận diện</Link></Button>
        </div>
      </section>
    );
  }

  return <ResultReport session={session} />;
}

function ResultReport({ session }: { session: PredictionSession }) {
  const desktop = useSyncExternalStore(subscribeToDesktopLayout, isDesktopLayout);
  const [zoom, setZoom] = useState(100);
  const [feedbackChoice, setFeedbackChoice] = useState<"yes" | "no">();
  const [feedbackNote, setFeedbackNote] = useState("");
  const [knowledgeTab, setKnowledgeTab] = useState("overview");
  const { result } = session;
  const showKnowledge = result.prediction && !result.prediction.isLowConfidence && result.disease;
  const summary = <PredictionSummary result={result} />;
  const image = <ResultImageViewer {...session} zoom={zoom} onZoomChange={setZoom} />;
  const topPredictions = <TopPredictions result={result} />;
  const metadata = <ResultMetadata result={result} />;
  const feedback = result.prediction && (
    <FeedbackDraft choice={feedbackChoice} note={feedbackNote} onChoiceChange={setFeedbackChoice} onNoteChange={setFeedbackNote} />
  );
  const knowledge = showKnowledge && (
    <div className="panel min-w-0 overflow-hidden">
      <DiseaseKnowledgeTabs disease={showKnowledge} value={knowledgeTab} onValueChange={setKnowledgeTab} />
      <p className="border-t border-line px-5 py-3 text-sm leading-6 text-muted">Thông tin dùng để tham khảo. Hãy nhờ cán bộ nông nghiệp xác nhận trước khi quyết định xử lý.</p>
    </div>
  );
  return (
    <div className="shell space-y-6 py-8 sm:py-10">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-2">
          {result.mode === "mock" && <MockBadge />}
          <h1 className="page-title">Kết quả nhận diện</h1>
        </div>
        <Button asChild variant="secondary"><Link to="/nhan-dien"><RefreshCw />Nhận diện ảnh khác</Link></Button>
      </header>
      {desktop ? (
        <>
          <div className="grid grid-cols-[minmax(0,5fr)_minmax(0,7fr)] items-start gap-5">
            <div className="min-w-0 space-y-4">{image}{metadata}</div>
            <div className="min-w-0 space-y-4">{summary}{topPredictions}{feedback}</div>
          </div>
          {knowledge}
        </>
      ) : (
        <div className="space-y-4">{summary}{image}{topPredictions}{metadata}{knowledge}{feedback}</div>
      )}
    </div>
  );
}
