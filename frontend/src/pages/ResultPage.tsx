import { FileImage, RefreshCw } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, useSyncExternalStore } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "../components/ui/Button";
import { DiseaseKnowledgeTabs } from "../components/ui/DiseaseKnowledgeTabs";
import { MockBadge } from "../components/ui/MockBadge";
import { FeedbackDraft } from "../features/prediction/FeedbackDraft";
import { useAuth } from "../features/auth/authContext";
import { authConfigured } from "../features/auth/supabase";
import { PredictionSummary, TopPredictions } from "../features/prediction/PredictionSummary";
import { ResultImageViewer, ResultMetadata, type ResultImageSource } from "../features/prediction/ResultImageViewer";
import { savePrediction, writeFeedback, type Feedback } from "../services/accountService";
import { apiError } from "../services/apiClient";
import type { PredictionDraft, PredictionResult, PredictionSession } from "../types/prediction";

const desktopQuery = "(min-width: 64rem)";

function subscribeToDesktopLayout(notify: () => void) {
  const media = window.matchMedia(desktopQuery);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
}

function isDesktopLayout() {
  return window.matchMedia(desktopQuery).matches;
}

export function ResultPage({ session, onDraftChange, onClaim }: {
  session: PredictionSession | null; onDraftChange: (draft: PredictionDraft) => void; onClaim: (owner: string) => void;
}) {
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

  return <ResultReport result={session.result} source={session} live={session} onDraftChange={onDraftChange} onClaim={onClaim} />;
}

export function ResultReport({ result, source, live, stored, onDraftChange, onClaim }: {
  result: PredictionResult; source: ResultImageSource; live?: PredictionSession;
  stored?: { id: string; feedback: Feedback | null }; onDraftChange?: (draft: PredictionDraft) => void; onClaim?: (owner: string) => void;
}) {
  const { session: account, loading } = useAuth();
  const navigate = useNavigate();
  const cache = useQueryClient();
  const desktop = useSyncExternalStore(subscribeToDesktopLayout, isDesktopLayout);
  const [zoom, setZoom] = useState(100);
  const [draft, setDraft] = useState<PredictionDraft>(() => stored?.feedback ? {
    choice: stored.feedback.isCorrect ? "yes" : "no", note: stored.feedback.comment ?? "",
  } : live?.draft ?? { note: "" });
  const [suggestedClass, setSuggestedClass] = useState(stored?.feedback?.suggestedClass ?? "");
  const [validationError, setValidationError] = useState("");
  const [knowledgeTab, setKnowledgeTab] = useState("overview");
  const save = useMutation({
    mutationFn: savePrediction,
    onSuccess: () => { void cache.invalidateQueries({ queryKey: ["private", account?.user.id, "history"] }); },
  });
  const savedId = stored?.id ?? save.data?.id;
  const send = useMutation({
    mutationFn: ({ id, value, existing }: { id: string; value: Feedback; existing: boolean }) =>
      writeFeedback(id, value, existing),
    onSuccess: (feedback, { id }) => {
      cache.setQueryData(["private", account?.user.id, "report", id], (old: object | undefined) => old && ({ ...old, feedback }));
    },
  });
  const updateDraft = (value: PredictionDraft) => { setDraft(value); onDraftChange?.(value); };
  const readyToSave = authConfigured && !!live?.intent && !!result.receipt;
  const handleSave = () => {
    if (!live || !readyToSave || loading || save.isPending) return;
    if (!account) { navigate("/dang-nhap", { state: { from: "/ket-qua" } }); return; }
    onClaim?.(account.user.id);
    save.mutate(live);
  };
  const handleSend = () => {
    if (!savedId || !draft.choice || !account || send.isPending) return;
    const candidate = draft.choice === "no" ? suggestedClass.trim() : "";
    if (candidate && !/^[a-zA-Z0-9_-]{1,100}$/.test(candidate)) {
      setValidationError("Mã lớp chỉ gồm chữ cái Latin, số, dấu gạch ngang hoặc gạch dưới.");
      return;
    }
    setValidationError("");
    send.mutate({ id: savedId, value: { isCorrect: draft.choice === "yes", comment: draft.note.trim() || null,
      suggestedClass: candidate || null }, existing: !!stored?.feedback || !!send.data });
  };
  const showKnowledge = result.prediction && !result.prediction.isLowConfidence && result.disease;
  const summary = <PredictionSummary result={result} />;
  const image = <ResultImageViewer source={source} zoom={zoom} onZoomChange={setZoom} />;
  const topPredictions = <TopPredictions result={result} />;
  const metadata = <ResultMetadata result={result} />;
  const feedback = (result.prediction || readyToSave || savedId) && (
    <FeedbackDraft choice={draft.choice} note={draft.note} onChoiceChange={(choice) => updateDraft({ ...draft, choice })}
      onNoteChange={(note) => updateDraft({ ...draft, note })} canSave={readyToSave && !loading}
      saving={save.isPending} saved={!!savedId} onSave={handleSave}
      sending={send.isPending} sent={!!stored?.feedback || !!send.data} onSend={handleSend}
      suggestedClass={suggestedClass} onSuggestedClassChange={setSuggestedClass}
      message={send.isSuccess ? "Đã lưu phản hồi." : save.isSuccess ? "Kết quả đã có trong lịch sử." : undefined}
      error={validationError || (send.isError ? apiError(send.error) : save.isError ? apiError(save.error) : undefined)} />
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
        <Button asChild variant="secondary">{stored ? <Link to="/lich-su">Quay lại lịch sử</Link>
          : <Link to="/nhan-dien"><RefreshCw />Nhận diện ảnh khác</Link>}</Button>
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
