import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, CalendarDays, ChevronLeft, ChevronRight, Download, Filter, History, ImageOff, ScanLine, Search, Trash2 } from "lucide-react";
import { Dialog } from "radix-ui";
import { useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "../components/ui/Button";
import { DialogFrame } from "../components/ui/DialogFrame";
import { Skeleton } from "../components/ui/Skeleton";
import { useAuth } from "../features/auth/authContext";
import { historyStatus } from "../features/prediction/historyStatus";
import { PrivateImage } from "../features/prediction/PrivateImage";
import { useDiseases } from "../hooks/useDiseases";
import { formatPercent } from "../lib/utils";
import { deletePrediction, exportHistoryCsv, getHistory, getReport, type HistoryFilters, type HistoryItem } from "../services/accountService";
import { downloadBlob } from "../features/prediction/downloadBlob";
import { apiError } from "../services/apiClient";
import { ResultReport } from "./ResultPage";

const initialFilters = { query: "", mode: "", diseaseId: "", from: "", to: "" };
const field = "mt-1.5 block h-11 w-full min-w-0 max-w-full rounded-xl border border-line bg-white px-3 text-sm";
const statusColors = {
  warning: "border-amber-200 bg-amber-50 text-amber-950",
  green: "border-green-200 bg-mist text-forest",
  neutral: "border-line bg-paper text-secondary",
} as const;

function dayBoundary(day: string, end = false) {
  if (!day) return undefined;
  const stamp = new Date(`${day}T${end ? "23:59:59.999" : "00:00:00.000"}`);
  const iso = stamp.toISOString();
  return end ? iso.replace(".999Z", ".9999999Z") : iso;
}

export function HistoryPage() {
  const { session, isCurrentAccount } = useAuth();
  const cache = useQueryClient();
  const user = session?.user.id ?? "";
  const [draft, setDraft] = useState(initialFilters);
  const [filter, setFilter] = useState<HistoryFilters>({});
  const [dateError, setDateError] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<HistoryItem | null>(null);
  const [exportTruncated, setExportTruncated] = useState(false);
  const deleteTrigger = useRef<HTMLButtonElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const catalog = useDiseases();
  const appliedClass = catalog.data?.find((item) => item.id === filter.diseaseId);
  const hasFilters = Object.values(filter).some(Boolean);
  const history = useQuery({
    queryKey: ["private", user, "history", page, filter],
    queryFn: ({ signal }) => getHistory({ page, ...filter }, signal, user),
  });
  const csv = useMutation({
    mutationKey: ["private", user, "history-export"],
    mutationFn: (applied: HistoryFilters) => exportHistoryCsv(applied, user),
    onSuccess: ({ blob, truncated }) => {
      if (!isCurrentAccount(user)) return;
      setExportTruncated(truncated);
      downloadBlob(blob, "tomatocare-lich-su.csv");
    },
  });
  const removal = useMutation({
    mutationKey: ["private", user, "delete"],
    mutationFn: ({ id, owner }: { id: string; owner: string }) => deletePrediction(id, owner),
    onSuccess: (_, { id, owner }) => {
      if (!isCurrentAccount(owner)) return;
      setSelected(null);
      cache.removeQueries({ queryKey: ["private", owner, "report", id], exact: true });
      cache.removeQueries({ queryKey: ["private", owner, "image", id], exact: true });
      if (history.data?.items.length === 1 && page > 1) setPage((value) => value - 1);
      void cache.invalidateQueries({ queryKey: ["private", owner, "history"] });
      toast.success("Đã xóa kết quả.");
    },
    onError: (_, { id, owner }) => {
      if (!isCurrentAccount(owner)) return;
      cache.removeQueries({ queryKey: ["private", owner, "report", id], exact: true });
      cache.removeQueries({ queryKey: ["private", owner, "image", id], exact: true });
      void cache.invalidateQueries({ queryKey: ["private", owner, "history"] });
    },
  });
  const pages = history.data ? Math.max(1, Math.ceil(history.data.total / history.data.pageSize)) : 1;
  const rangeStart = history.data?.items.length ? (page - 1) * history.data.pageSize + 1 : 0;
  const clear = () => { setDraft(initialFilters); setFilter({}); setDateError(""); setPage(1); };
  const apply = () => {
    if (draft.from && draft.to && draft.from > draft.to) {
      setDateError("Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.");
      return;
    }
    setDateError("");
    setPage(1);
    setFilter({ query: draft.query.trim() || undefined, mode: draft.mode || undefined,
      diseaseId: draft.diseaseId || undefined, from: dayBoundary(draft.from), to: dayBoundary(draft.to, true) });
  };

  return (
    <section className="shell space-y-5 py-6 sm:py-10">
      <header className="panel botanical-hero flex flex-wrap items-end justify-between gap-4 p-5 sm:p-7">
        <div>
          <span className="icon-tile mb-3 bg-white"><History aria-hidden="true" className="size-5" /></span>
          <h1 ref={title} tabIndex={-1} className="page-title">Lịch sử nhận diện</h1>
          <p className="mt-2 text-sm leading-6 text-secondary">Xem lại ảnh, kết quả và phản hồi bạn đã lưu.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="secondary" disabled={!user || csv.isPending}
            onClick={() => { setExportTruncated(false); csv.mutate(filter); }}>
            <Download /> {csv.isPending ? "Đang xuất…" : "Tải CSV theo bộ lọc"}
          </Button>
          <Button asChild><Link to="/nhan-dien"><ScanLine /> Nhận diện ảnh mới</Link></Button>
        </div>
      </header>
      {exportTruncated && <p role="status" className="text-sm text-secondary">
        CSV chứa 1.000 kết quả mới nhất. Thu hẹp bộ lọc để tải các kết quả khác.
      </p>}
      {csv.isError && <p role="alert" className="text-sm text-alert">Không thể xuất lịch sử. Vui lòng thử lại.</p>}
      <form className="panel space-y-4 p-4 sm:p-5" onSubmit={(event) => { event.preventDefault(); apply(); }}>
        <h2 className="flex items-center gap-2 text-sm font-bold"><Filter className="size-4 text-forest" aria-hidden="true" /> Tìm kiếm và lọc</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr_1fr]">
          <label className="relative min-w-0 text-sm font-semibold">Tìm kết quả
            <Search className="pointer-events-none absolute bottom-3.5 left-3 size-4 text-muted" aria-hidden="true" />
            <input type="search" value={draft.query} maxLength={120} placeholder="Tiêu đề, tên bệnh hoặc mã lớp"
              onChange={(event) => setDraft({ ...draft, query: event.target.value })} className={`${field} pl-9`} />
          </label>
          <div className="min-w-0 text-sm font-semibold">
            <label htmlFor="history-mode">Chế độ</label>
            <select id="history-mode" value={draft.mode} onChange={(event) => setDraft({ ...draft, mode: event.target.value })} className={field}>
              <option value="">Tất cả</option><option value="mock">Mô phỏng</option><option value="model">Mô hình thật</option>
            </select>
          </div>
          <div className="min-w-0 text-sm font-semibold">
            <label htmlFor="history-disease">Lớp nhận diện</label>
            <select id="history-disease" value={draft.diseaseId} onChange={(event) => setDraft({ ...draft, diseaseId: event.target.value })}
              disabled={!catalog.data} className={field}>
              <option value="">Tất cả</option>
              {catalog.data?.map((disease) => <option key={disease.id} value={disease.id}>{disease.info.displayNameVi}</option>)}
            </select>
          </div>
          <label className="min-w-0 text-sm font-semibold">Từ ngày
            <input type="date" value={draft.from} onChange={(event) => setDraft({ ...draft, from: event.target.value })}
              aria-invalid={!!dateError} aria-describedby={dateError ? "history-date-error" : undefined} className={field} />
          </label>
          <label className="min-w-0 text-sm font-semibold">Đến ngày
            <input type="date" value={draft.to} onChange={(event) => setDraft({ ...draft, to: event.target.value })}
              aria-invalid={!!dateError} aria-describedby={dateError ? "history-date-error" : undefined} className={field} />
          </label>
        </div>
        {dateError && <p id="history-date-error" role="alert" className="text-sm text-alert">{dateError}</p>}
        <div className="flex flex-wrap gap-2">
          <Button type="submit">Áp dụng bộ lọc</Button>
          <Button type="button" variant="ghost" disabled={!hasFilters && !Object.values(draft).some(Boolean)} onClick={clear}>Xóa bộ lọc</Button>
        </div>
        {filter.diseaseId && <p className="text-xs text-secondary">{appliedClass
          ? <>Kết quả có ít nhất một vùng thuộc lớp <strong>{appliedClass.info.displayNameVi}</strong>.</>
          : "Kết quả có vùng thuộc lớp đã chọn."}</p>}
      </form>
      {history.data && <p role="status" className="text-sm font-semibold text-secondary">
        {history.data.total} {hasFilters ? "kết quả phù hợp" : "kết quả đã lưu"}
      </p>}
      {history.isPending && <div role="status" aria-label="Đang tải lịch sử" className="space-y-3">
        {[1, 2, 3].map((item) => <div key={item} className="panel flex gap-4 p-4"><Skeleton className="size-16 shrink-0 bg-line" />
          <div className="flex-1 space-y-2 py-1"><Skeleton className="h-5 w-1/2 bg-line" /><Skeleton className="h-4 w-1/3 bg-line" /></div></div>)}
      </div>}
      {history.isError && <div className="panel space-y-3 p-5" role="alert"><p>{apiError(history.error)}</p>
        <Button onClick={() => void history.refetch()}>Thử lại</Button></div>}
      {history.data?.items.length === 0 && (
        <div className="panel preview-enter space-y-3 p-7 text-center sm:p-10">
          <span className="icon-tile mx-auto">{hasFilters ? <Search className="size-5" /> : <History className="size-5" />}</span>
          <h2 className="section-title">{hasFilters ? "Không tìm thấy kết quả phù hợp" : "Chưa có kết quả đã lưu"}</h2>
          <p className="text-sm text-secondary">{hasFilters ? "Thử đổi từ khóa hoặc xóa bộ lọc để xem các kết quả khác." : "Sau khi nhận diện lá, hãy chọn lưu kết quả để xem lại tại đây."}</p>
          {hasFilters ? <Button variant="secondary" onClick={clear}>Xóa bộ lọc</Button>
            : <Button asChild><Link to="/nhan-dien">Bắt đầu nhận diện <ArrowRight /></Link></Button>}
        </div>
      )}
      {history.data && history.data.items.length > 0 && (
        <ul className="space-y-3">
          {history.data.items.map((item) => {
            const state = historyStatus(item);
            return (
              <li key={item.id} className="panel grid grid-cols-[auto_minmax(0,1fr)] gap-3 p-3 transition-colors hover:border-green-200 sm:gap-4 sm:p-4 md:grid-cols-[auto_minmax(0,1fr)_auto] md:items-center">
                <div className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-lg bg-mist text-forest sm:h-20 sm:w-24">
                  {item.hasStoredImage && item.status === "completed" ? <PrivateImage id={item.id} alt="Ảnh lá đã lưu" className="size-full object-cover" />
                    : <ImageOff className="size-5" aria-hidden="true" />}
                </div>
                <div className="min-w-0 space-y-1.5 text-sm">
                  <h2 className="wrap-anywhere font-bold">{item.title || state.title}</h2>
                  {item.title && <p className="wrap-anywhere text-xs text-secondary">{state.title}</p>}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className={`rounded-full border px-2 py-0.5 text-xs font-semibold ${statusColors[state.tone]}`}>{state.badge}</span>
                    <span className="rounded-full border border-line bg-paper px-2 py-0.5 text-xs font-semibold text-secondary">{item.mode === "mock" ? "Mô phỏng" : "Model"}</span>
                  </div>
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-secondary">
                    <CalendarDays className="size-3.5" aria-hidden="true" />
                    <time dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleString("vi-VN")}</time>
                    <span className="wrap-anywhere">Model {item.modelVersion}</span>
                    {item.confidence != null && <span>Độ tin cậy {formatPercent(item.confidence)}</span>}
                  </p>
                  {state.guidance && <p className="text-xs leading-5 text-amber-950">{state.guidance}</p>}
                </div>
                <div className="col-span-2 flex flex-wrap gap-2 border-t border-line pt-2 md:col-span-1 md:border-0 md:pt-0">
                  {item.status === "completed" && <Button asChild variant="secondary"><Link to={`/lich-su/${item.id}`}>Xem chi tiết <ArrowRight /></Link></Button>}
                  <Button type="button" variant="ghost" size="icon" className="text-alert" aria-label="Xóa kết quả" onClick={(event) => {
                    deleteTrigger.current = event.currentTarget;
                    removal.reset();
                    setSelected(item);
                  }}><Trash2 /></Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {history.data && (pages > 1 || page > 1) && <nav aria-label="Phân trang lịch sử" className="panel flex flex-wrap items-center justify-between gap-3 p-3 sm:px-4">
        <p className="text-xs text-secondary">Hiển thị {rangeStart}–{rangeStart ? rangeStart + history.data.items.length - 1 : 0} / {history.data.total}</p>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="icon" disabled={page === 1} aria-label="Trang trước" onClick={() => setPage((value) => value - 1)}><ChevronLeft /></Button>
          <span className="text-sm">Trang {Math.min(page, pages)}/{pages}</span>
          <Button variant="secondary" size="icon" disabled={page >= pages} aria-label="Trang sau" onClick={() => setPage((value) => value + 1)}><ChevronRight /></Button>
        </div>
      </nav>}
      <Dialog.Root open={!!selected} onOpenChange={(open) => { if (!open && !removal.isPending) setSelected(null); }}>
        {selected && <DialogFrame title="Xóa kết quả nhận diện?" description="Ảnh đã lưu và phản hồi liên quan sẽ bị xóa vĩnh viễn."
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            const restore = !removal.isSuccess && deleteTrigger.current?.isConnected ? deleteTrigger.current : title.current;
            restore?.focus({ preventScroll: true });
          }}>
          <div className="space-y-4 p-4 sm:p-5">
            <p className="flex items-center gap-2 rounded-lg bg-paper p-3 text-sm font-semibold"><Trash2 className="size-4 text-alert" />{historyStatus(selected).title}</p>
            {removal.isError && <p role="alert" className="text-sm text-alert">{apiError(removal.error)}</p>}
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="secondary" disabled={removal.isPending} onClick={() => setSelected(null)}>Hủy</Button>
              <Button variant="danger" disabled={removal.isPending} onClick={() => removal.mutate({ id: selected.id, owner: user })}>
                {removal.isPending ? "Đang xóa…" : "Xác nhận xóa"}
              </Button>
            </div>
          </div>
        </DialogFrame>}
      </Dialog.Root>
    </section>
  );
}

export function HistoryDetailPage() {
  const { session } = useAuth();
  const { id = "" } = useParams();
  const report = useQuery({
    queryKey: ["private", session?.user.id, "report", id],
    queryFn: ({ signal }) => getReport(id, signal, session?.user.id), retry: false,
  });
  if (report.isPending) return <p role="status" className="workbench py-8">Đang tải kết quả…</p>;
  if (report.isError) return <div className="workbench space-y-4 py-8" role="alert"><p>{apiError(report.error)}</p>
    <Button asChild variant="secondary"><Link to="/lich-su">Quay lại lịch sử</Link></Button></div>;
  return <ResultReport key={id} result={report.data.result} source={{ id }}
    stored={{ id, feedback: report.data.feedback, savedAt: report.data.item.createdAt,
      metadata: { title: report.data.item.title ?? null, personalNote: report.data.item.personalNote ?? null } }} />;
}
