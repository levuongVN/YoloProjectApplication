import { BookOpen, Search } from "lucide-react";
import { Dialog } from "radix-ui";
import { useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Button } from "../components/ui/Button";
import { DialogFrame } from "../components/ui/DialogFrame";
import { DiseaseKnowledgeTabs } from "../components/ui/DiseaseKnowledgeTabs";
import { Skeleton } from "../components/ui/Skeleton";
import { env } from "../config/env";
import { filterCatalog, type Category } from "../features/disease-library/catalog";
import { DiseaseArtwork, DiseaseCard } from "../features/disease-library/DiseaseCard";
import { LazyLeafInspector } from "../features/leaf-inspector/LazyLeafInspector";
import { useDiseases } from "../hooks/useDiseases";

const filters: (Category | "Tất cả")[] = ["Tất cả", "Nấm", "Nấm giả", "Vi khuẩn", "Virus", "Khỏe mạnh", "Khác"];

export function LibraryPage() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<(typeof filters)[number]>("Tất cả");
  const [params, setParams] = useSearchParams();
  const search = useRef<HTMLInputElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const catalog = useDiseases();
  const rows = filterCatalog(catalog.data ?? [], query, category);
  const selected = catalog.data?.find((disease) => disease.id === params.get("benh"));
  const selectDisease = (id?: string) => {
    const next = new URLSearchParams(params);
    if (id) next.set("benh", id);
    else next.delete("benh");
    setParams(next, { replace: true });
  };

  return (
    <div className="shell space-y-6 py-8 sm:py-10">
      <header>
        <h1 className="page-title">Thư viện bệnh lá cà chua</h1>
        <p className="mt-2 max-w-3xl leading-7 text-secondary">Tra cứu triệu chứng, điều kiện phát sinh và hướng dẫn phòng ngừa theo từng nhóm tác nhân.</p>
        {env.mode === "mock" && <p className="mt-2 text-sm text-muted">Danh mục minh họa giao diện; các lớp chính thức phụ thuộc model được tích hợp.</p>}
      </header>
      <div className="panel flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
        <label className="relative w-full lg:max-w-[350px]">
          <span className="sr-only">Tìm bệnh</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input ref={search} type="search" value={query} onChange={(event) => setQuery(event.target.value)}
            placeholder="Tìm theo tên tiếng Việt hoặc Anh…" className="h-11 w-full rounded-xl border border-line bg-white pl-10 pr-3 text-sm placeholder:text-muted" />
        </label>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Lọc theo nhóm tác nhân">
          {filters.filter((item) => item !== "Khác" || catalog.data?.some((row) => row.category === item)).map((item) => (
            <button key={item} type="button" onClick={() => setCategory(item)} aria-pressed={category === item}
              className="min-h-11 rounded-lg bg-paper px-3 text-sm font-semibold text-secondary transition-colors hover:bg-mist aria-pressed:bg-forest aria-pressed:text-white">{item}</button>
          ))}
        </div>
      </div>

      {catalog.isPending && <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" role="status" aria-label="Đang tải thư viện">{Array.from({ length: 6 }, (_, i) => <Skeleton className="h-72 bg-line" key={i} />)}</div>}
      {catalog.isError && <div className="panel p-6 text-center" role="alert"><p className="mb-3 font-semibold">Không tải được thư viện bệnh</p><Button type="button" variant="secondary" onClick={() => void catalog.refetch()}>Thử lại</Button></div>}
      {catalog.isSuccess && (rows.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((disease) => (
            <DiseaseCard key={disease.id} disease={disease} onSelect={() => {
              opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
              selectDisease(disease.id);
            }} />
          ))}
        </div>
      ) : (
        <section className="panel px-5 py-10 text-center">
          <BookOpen className="mx-auto mb-3 size-7 text-muted" aria-hidden="true" />
          <h2 className="font-bold">{catalog.data.length ? "Không tìm thấy bệnh phù hợp" : "Thư viện chưa có mục công khai"}</h2>
          {catalog.data.length > 0 && <Button type="button" variant="secondary" className="mt-4" onClick={() => { setQuery(""); setCategory("Tất cả"); }}>Xóa bộ lọc</Button>}
        </section>
      ))}

      <section className="space-y-3 pt-4" aria-labelledby="viewer-title">
        <h2 id="viewer-title" className="section-title">Quan sát dấu hiệu trên mô hình 3D</h2>
        <LazyLeafInspector />
      </section>

      <Dialog.Root open={!!selected} onOpenChange={(open) => { if (!open) selectDisease(); }}>
        {selected && (
          <DialogFrame title={selected.info.displayNameVi} description={`${selected.info.displayNameEn} · ${selected.category}`}
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              (opener.current?.isConnected ? opener.current : search.current)?.focus();
            }}>
            <div className="mx-5 mt-5 aspect-[16/7] overflow-hidden rounded-xl border border-line bg-paper"><DiseaseArtwork disease={selected} /></div>
            <DiseaseKnowledgeTabs key={selected.id} disease={selected.info} conditions={selected.conditions} />
          </DialogFrame>
        )}
      </Dialog.Root>
    </div>
  );
}
