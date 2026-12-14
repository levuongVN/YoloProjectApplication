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
import { DetectionRegions } from "../features/prediction/DetectionRegions";
import { PredictionSummary, TopPredictions } from "../features/prediction/PredictionSummary";
import { ImageQualityNotice } from "../features/prediction/ImageQualityNotice";
import { ResultExports } from "../features/prediction/ResultExports";
import { HistoryMetadataEditor } from "../features/prediction/HistoryMetadataEditor";
import { ResultImageViewer, ResultMetadata, type ResultImageSource } from "../features/prediction/ResultImageViewer";
import { savePrediction, writeFeedback, type Feedback, type HistoryMetadata } from "../services/accountService";
import { formatPercent } from "../lib/utils";
import { apiError, apiProblemCode, needsSignIn } from "../services/apiClient";
import { useDiseases } from "../hooks/useDiseases";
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

  return <ResultReport key={session.intent} result={session.result} source={session} live={session} onDraftChange={onDraftChange} onClaim={onClaim} />;
}

export function ResultReport({ result, source, live, stored, onDraftChange, onClaim }: {
  result: PredictionResult; source: ResultImageSource; live?: PredictionSession;
  stored?: { id: string; feedback: Feedback | null; savedAt?: string; metadata?: HistoryMetadata };
  onDraftChange?: (draft: PredictionDraft) => void; onClaim?: (owner: string) => void;
}) {
  const { session: account, loading, isCurrentAccount } = useAuth();
  const accountId = account?.user.id;
  const navigate = useNavigate();
  const cache = useQueryClient();
  const desktop = useSyncExternalStore(subscribeToDesktopLayout, isDesktopLayout);
  const [zoom, setZoom] = useState(100);
  const [boxesVisible, setBoxesVisible] = useState(true);
  const [selected, setSelected] = useState<number | null>(null);
  const [classFilter, setClassFilter] = useState<string | null>(null);
  const [draft, setDraft] = useState<PredictionDraft>(() => stored?.feedback ? {
    choice: stored.feedback.isCorrect ? "yes" : "no", note: stored.feedback.comment ?? "",
  } : live?.draft ?? { note: "" });
  const [suggestedClass, setSuggestedClass] = useState(stored?.feedback?.suggestedClass ?? "");
  const [knowledgeTab, setKnowledgeTab] = useState("overview");
  const save = useMutation({
    mutationKey: ["private", accountId, "save"],
    mutationFn: ({ session, owner }: { session: PredictionSession; owner: string }) => savePrediction(session, owner),
    onSuccess: (_, { owner }) => {
      if (isCurrentAccount(owner)) void cache.invalidateQueries({ queryKey: ["private", owner, "history"] });
    },
  });
  const savedId = stored?.id ?? save.data?.id;
  const send = useMutation({
    mutationKey: ["private", accountId, "feedback", savedId],
    mutationFn: ({ id, value, existing, owner }: { id: string; value: Feedback; existing: boolean; owner: string }) =>
      writeFeedback(id, value, existing, owner),
    onSuccess: (feedback, { id, owner }) => {
      if (isCurrentAccount(owner)) cache.setQueryData(["private", owner, "report", id], (old: object | undefined) => old && ({ ...old, feedback }));
    },
    onError: (error) => {
      if (apiProblemCode(error) === "suggestion_unavailable") void cache.invalidateQueries({ queryKey: ["disease-catalog"] });
    },
  });
  const updateDraft = (value: PredictionDraft) => { setDraft(value); onDraftChange?.(value); };
  const readyToSave = authConfigured && !!live?.intent && !!result.receipt;
  const saveCode = apiProblemCode(save.error);
  const requiresNewResult = saveCode === "receipt_expired" || saveCode === "receipt_unavailable" || saveCode === "receipt_invalid";
  const handleSave = () => {
    if (!live || !readyToSave || loading || save.isPending || requiresNewResult) return;
    if (!accountId) { navigate("/dang-nhap", { state: { from: "/ket-qua" } }); return; }
    onClaim?.(accountId);
    save.mutate({ session: live, owner: accountId });
  };
  const handleSend = () => {
    if (!savedId || !draft.choice || !accountId || send.isPending) return;
    const candidate = draft.choice === "no" ? suggestedClass : "";
    send.mutate({ id: savedId, value: { isCorrect: draft.choice === "yes", comment: draft.note.trim() || null,
      suggestedClass: candidate || null }, existing: !!stored?.feedback || !!send.data, owner: accountId });
  };
  const detection = result.model.taskType === "detection";
  const catalog = useDiseases(detection && result.detections.length > 0);
  const selectedRegion = selected === null ? undefined : result.detections[selected];
  const knowledgeClass = selectedRegion?.className ?? classFilter;
  const selectedDisease = catalog.data?.find((item) => item.className === knowledgeClass)?.info;
  const primaryKnowledge = result.prediction && !result.prediction.isLowConfidence && result.disease;
  const showKnowledge = knowledgeClass && knowledgeClass !== result.prediction?.className
    ? selectedDisease : primaryKnowledge ?? selectedDisease;
  const select = (index: number) => { setSelected(index); setKnowledgeTab("overview"); };
  const filterRegions = (key: string | null) => {
    setClassFilter(key);
    if (key && key !== selectedRegion?.className) { setSelected(null); setKnowledgeTab("overview"); }
  };
  const dimensions = result.imageWidth && result.imageHeight ? { width: result.imageWidth, height: result.imageHeight } : undefined;
  const multipleClasses = detection && new Set(result.detections.map((item) => item.className)).size > 1;
  const mixedHealth = multipleClasses && result.detections.some((item) => item.className === "healthy");
  const summary = <>
    <PredictionSummary result={result} />
    <ImageQualityNotice issues={live?.imageQualityIssues ?? []} />
    {multipleClasses && <p role="status" className="panel px-4 py-3 text-sm text-secondary">
      {mixedHealth ? "Ảnh có cả vùng lá khỏe và vùng có dấu hiệu bệnh hoặc sâu hại." : "Ảnh có nhiều lớp được phát hiện."} Chọn một vùng để xem kiến thức tương ứng.
    </p>}
  </>;
  const image = <ResultImageViewer source={source} zoom={zoom} onZoomChange={setZoom}
    detections={detection ? result.detections : []} dimensions={dimensions} selected={selected} onSelect={select}
    boxesVisible={boxesVisible} onBoxesVisibilityChange={setBoxesVisible} classFilter={classFilter} />;
  const topPredictions = !detection && <TopPredictions result={result} />;
  const regions = detection && <DetectionRegions detections={result.detections} selected={selected} onSelect={select}
    classFilter={classFilter} onClassFilter={filterRegions} />;
  const metadata = <ResultMetadata result={result} />;
  const feedback = (result.prediction || readyToSave || savedId) && (
    <FeedbackDraft choice={draft.choice} note={draft.note} onChoiceChange={(choice) => updateDraft({ ...draft, choice })}
      onNoteChange={(note) => updateDraft({ ...draft, note })} canSave={readyToSave && !loading && !requiresNewResult}
      saving={save.isPending} saved={!!savedId} onSave={handleSave}
      sending={send.isPending} sent={!!stored?.feedback || !!send.data} onSend={handleSend}
      suggestedClass={suggestedClass} onSuggestedClassChange={(value) => { setSuggestedClass(value); if (send.isError) send.reset(); }}
      message={send.isSuccess ? "Đã lưu phản hồi." : save.isSuccess ? "Kết quả đã có trong lịch sử." : undefined}
      error={send.isError ? apiError(send.error) : save.isError ? apiError(save.error) : undefined}
      recovery={requiresNewResult ? <Button asChild variant="secondary"><Link to="/nhan-dien">Nhận diện lại ảnh</Link></Button>
        : needsSignIn(save.error ?? send.error) ? <Button asChild variant="secondary">
          <Link to="/dang-nhap" state={{ from: stored ? `/lich-su/${stored.id}` : "/ket-qua" }}>Đăng nhập lại</Link>
        </Button> : undefined} />
  );
  const knowledge = showKnowledge && (
    <div className="panel min-w-0 overflow-hidden">
      {detection && <div className="space-y-1 px-5 pt-4">
        <h2 className="text-base font-bold">Kiến thức · {showKnowledge.displayNameVi}</h2>
        {selectedRegion && selected !== null && <p className="text-xs text-secondary">Vùng đang xem {selected + 1} · Độ tin cậy của vùng {formatPercent(selectedRegion.confidence)}</p>}
      </div>}
      <DiseaseKnowledgeTabs disease={showKnowledge} value={knowledgeTab} onValueChange={setKnowledgeTab} />
      <p className="border-t border-line px-5 py-3 text-sm leading-6 text-muted">Thông tin dùng để tham khảo. Hãy nhờ cán bộ nông nghiệp xác nhận trước khi quyết định xử lý.</p>
    </div>
  ) || (knowledgeClass && <p role="status" className="panel p-4 text-sm text-secondary">
    {catalog.isPending ? "Đang tải kiến thức cho lớp đã chọn…" : "Chưa có thông tin công khai cho lớp đã chọn."}
  </p>);
  return (
    <div className="shell space-y-6 py-8 sm:py-10">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-2">
          {result.mode === "mock" && <MockBadge />}
          <h1 className="page-title">Kết quả nhận diện</h1>
        </div>
        <div className="flex flex-wrap items-start gap-2">
          <ResultExports key={accountId ?? "guest"} source={source} result={result} classFilter={classFilter}
            savedId={savedId} savedAt={stored?.savedAt} />
          <Button asChild variant="secondary">{stored ? <Link to="/lich-su">Quay lại lịch sử</Link>
            : <Link to="/nhan-dien"><RefreshCw />Nhận diện ảnh khác</Link>}</Button>
        </div>
      </header>
      {stored?.metadata && accountId && <HistoryMetadataEditor key={stored.id} id={stored.id}
        initial={stored.metadata} owner={accountId} />}
      {desktop ? (
        <>
          <div className="grid grid-cols-[minmax(0,5fr)_minmax(0,7fr)] items-start gap-5">
            <div className="min-w-0 space-y-4">{image}{metadata}</div>
            <div className="min-w-0 space-y-4">{summary}{regions}{topPredictions}{feedback}</div>
          </div>
          {knowledge}
        </>
      ) : (
        <div className="space-y-4">{summary}{image}{regions}{topPredictions}{metadata}{knowledge}{feedback}</div>
      )}
    </div>
  );
}
