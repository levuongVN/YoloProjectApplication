import { FileImage, RefreshCw } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "../components/ui/Button";
import { DiseaseKnowledgeTabs } from "../components/ui/DiseaseKnowledgeTabs";
import { MockBadge } from "../components/ui/MockBadge";
import { FeedbackDraft } from "../features/prediction/FeedbackDraft";
import { PredictionSummary } from "../features/prediction/PredictionSummary";
import { ResultImageViewer } from "../features/prediction/ResultImageViewer";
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
      <div className="grid gap-5 lg:grid-cols-[5fr_7fr]">
        <ResultImageViewer {...session} />
        <div className="min-w-0 space-y-4">
          <PredictionSummary result={result} />
          {result.prediction && <FeedbackDraft />}
        </div>
      </div>
      {showKnowledge && (
        <div className="panel overflow-hidden">
          <DiseaseKnowledgeTabs disease={showKnowledge} />
          <p className="border-t border-line px-5 py-3 text-sm leading-6 text-muted">Thông tin dùng để tham khảo. Hãy nhờ cán bộ nông nghiệp xác nhận trước khi quyết định xử lý.</p>
        </div>
      )}
    </div>
  );
}
