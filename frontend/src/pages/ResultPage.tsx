import { FileImage, RefreshCw } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "../components/ui/Button";
import { DiseaseKnowledgeTabs } from "../components/ui/DiseaseKnowledgeTabs";
import { MockBadge } from "../components/ui/MockBadge";
import { FeedbackDraft } from "../features/prediction/FeedbackDraft";
import { PredictionSummary, TopPredictions } from "../features/prediction/PredictionSummary";
import { ResultImageViewer, ResultMetadata } from "../features/prediction/ResultImageViewer";
import type { PredictionSession } from "../types/prediction";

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

  const { result } = session;
  const showKnowledge = result.prediction && !result.prediction.isLowConfidence && result.disease;
  return (
    <div className="shell space-y-6 py-8 sm:py-10">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-2">
          {result.mode === "mock" && <MockBadge />}
          <h1 className="page-title">Kết quả nhận diện</h1>
        </div>
        <Button asChild variant="secondary"><Link to="/nhan-dien"><RefreshCw />Nhận diện ảnh khác</Link></Button>
      </header>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-x-5">
        <div className="lg:col-start-2 lg:row-start-1"><PredictionSummary result={result} /></div>
        <div className="lg:col-start-1 lg:row-start-1"><ResultImageViewer {...session} /></div>
        {result.topPredictions.length > 0 && <div className="lg:col-start-2 lg:row-start-2"><TopPredictions result={result} /></div>}
        <div className="lg:col-start-1 lg:row-start-2"><ResultMetadata result={result} /></div>
        {showKnowledge && (
          <div className="panel min-w-0 overflow-hidden lg:col-start-2 lg:row-start-3">
            <DiseaseKnowledgeTabs disease={showKnowledge} />
            <p className="border-t border-line px-5 py-3 text-sm leading-6 text-muted">Thông tin dùng để tham khảo. Hãy nhờ cán bộ nông nghiệp xác nhận trước khi quyết định xử lý.</p>
          </div>
        )}
        {result.prediction && <div className="lg:col-start-2"><FeedbackDraft /></div>}
      </div>
    </div>
  );
}
