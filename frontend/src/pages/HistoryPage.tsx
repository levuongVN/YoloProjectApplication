import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Dialog } from "radix-ui";
import { useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "../components/ui/Button";
import { DialogFrame } from "../components/ui/DialogFrame";
import { Skeleton } from "../components/ui/Skeleton";
import { useAuth } from "../features/auth/authContext";
import { PrivateImage } from "../features/prediction/PrivateImage";
import { formatPercent } from "../lib/utils";
import { deletePrediction, getHistory, getReport, type HistoryItem } from "../services/accountService";
import { apiError } from "../services/apiClient";
import { ResultReport } from "./ResultPage";

export function HistoryPage() {
  const { session } = useAuth();
  const cache = useQueryClient();
  const user = session?.user.id;
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<HistoryItem | null>(null);
  const deleteTrigger = useRef<HTMLButtonElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const history = useQuery({
    queryKey: ["private", user, "history", page, query, mode],
    queryFn: ({ signal }) => getHistory({ page, query: query || undefined, mode: mode || undefined }, signal),
  });
  const removal = useMutation({
    mutationFn: deletePrediction,
    onSuccess: () => {
      setSelected(null);
      if (history.data?.items.length === 1 && page > 1) setPage((value) => value - 1);
      void cache.invalidateQueries({ queryKey: ["private", user, "history"] });
      toast.success("Đã xóa kết quả.");
    },
    onError: () => { void cache.invalidateQueries({ queryKey: ["private", user, "history"] }); },
  });
  const pages = history.data ? Math.max(1, Math.ceil(history.data.total / history.data.pageSize)) : 1;
  return (
    <section className="shell space-y-5 py-8 sm:py-10">
      <h1 ref={title} tabIndex={-1} className="page-title">Lịch sử nhận diện</h1>
      <form className="panel flex flex-wrap items-end gap-3 p-4" onSubmit={(event) => { event.preventDefault(); setPage(1); setQuery(search.trim()); }}>
        <label className="min-w-44 flex-1 text-sm font-semibold">Tìm kết quả
          <input type="search" value={search} maxLength={120} onChange={(event) => setSearch(event.target.value)}
            className="mt-1.5 block h-11 w-full rounded-xl border border-line px-3" />
        </label>
        <label className="text-sm font-semibold">Chế độ
          <select value={mode} onChange={(event) => { setMode(event.target.value); setPage(1); }}
            className="mt-1.5 block h-11 rounded-xl border border-line bg-white px-3">
            <option value="">Tất cả</option><option value="mock">Mô phỏng</option><option value="model">Model</option>
          </select>
        </label>
        <Button type="submit">Tìm kiếm</Button>
      </form>
      {history.isPending && <div role="status" aria-label="Đang tải lịch sử" className="space-y-3">
        <Skeleton className="h-28 bg-line" /><Skeleton className="h-28 bg-line" />
      </div>}
      {history.isError && <div className="panel space-y-3 p-5" role="alert"><p>{apiError(history.error)}</p>
        <Button onClick={() => void history.refetch()}>Thử lại</Button></div>}
      {history.data?.items.length === 0 && (
        <div className="panel p-8 text-center"><h2 className="section-title">{query || mode ? "Không tìm thấy kết quả phù hợp" : "Chưa có kết quả đã lưu"}</h2>
          {!query && !mode && <Button asChild className="mt-4"><Link to="/nhan-dien">Bắt đầu nhận diện</Link></Button>}</div>
      )}
      {history.data && history.data.items.length > 0 && (
        <ul className="space-y-3">
          {history.data.items.map((item) => (
            <li key={item.id} className="panel flex flex-wrap gap-4 p-4 sm:items-center">
              <div className="h-20 w-24 shrink-0 overflow-hidden rounded-lg bg-mist">
                {item.hasStoredImage && item.status === "completed" && <PrivateImage id={item.id} alt="Ảnh lá đã lưu" className="size-full object-cover" />}
              </div>
              <div className="min-w-32 flex-1 space-y-1 text-sm">
                <h2 className="wrap-anywhere font-bold">{item.diseaseName || item.predictedClass || "Không có kết quả phù hợp"}</h2>
                <p className="text-secondary">{item.mode === "mock" ? "Mô phỏng" : "Model"} · {item.modelVersion}
                  {item.confidence != null && ` · ${formatPercent(item.confidence)}`}</p>
                <p className="text-muted"><time dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleString("vi-VN")}</time></p>
                {item.status === "deleting" && <p className="text-amber-950">Đang chờ xóa ảnh. Có thể thử xóa lại.</p>}
              </div>
              <div className="flex flex-wrap gap-2">
                {item.status === "completed" && <Button asChild variant="secondary"><Link to={`/lich-su/${item.id}`}>Xem chi tiết</Link></Button>}
                <Button type="button" variant="danger" onClick={(event) => {
                  deleteTrigger.current = event.currentTarget;
                  removal.reset();
                  setSelected(item);
                }}>Xóa kết quả</Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {history.data && pages > 1 && <nav aria-label="Phân trang lịch sử" className="flex items-center gap-3">
        <Button variant="secondary" disabled={page === 1} onClick={() => setPage((value) => value - 1)}>Trước</Button>
        <span className="text-sm">Trang {page}/{pages}</span>
        <Button variant="secondary" disabled={page >= pages} onClick={() => setPage((value) => value + 1)}>Sau</Button>
      </nav>}
      <Dialog.Root open={!!selected} onOpenChange={(open) => { if (!open && !removal.isPending) setSelected(null); }}>
        {selected && <DialogFrame title="Xóa kết quả nhận diện?" description="Ảnh đã lưu và phản hồi của kết quả này sẽ bị xóa."
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            const restore = !removal.isSuccess && deleteTrigger.current?.isConnected ? deleteTrigger.current : title.current;
            restore?.focus({ preventScroll: true });
          }}>
          <div className="space-y-3 p-4">
            {removal.isError && <p role="alert" className="text-sm text-alert">{apiError(removal.error)}</p>}
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" disabled={removal.isPending} onClick={() => setSelected(null)}>Hủy</Button>
              <Button variant="danger" disabled={removal.isPending} onClick={() => removal.mutate(selected.id)}>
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
    queryFn: ({ signal }) => getReport(id, signal), retry: false,
  });
  if (report.isPending) return <p role="status" className="workbench py-8">Đang tải kết quả…</p>;
  if (report.isError) return <div className="workbench space-y-4 py-8" role="alert"><p>{apiError(report.error)}</p>
    <Button asChild variant="secondary"><Link to="/lich-su">Quay lại lịch sử</Link></Button></div>;
  return <ResultReport key={id} result={report.data.result} source={{ id }} stored={{ id, feedback: report.data.feedback }} />;
}
