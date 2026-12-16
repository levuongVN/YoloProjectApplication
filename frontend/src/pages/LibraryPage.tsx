import { BookOpen, Search, X } from "lucide-react";
import { Dialog } from "radix-ui";
import { useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Button } from "../components/ui/Button";
import { DialogFrame } from "../components/ui/DialogFrame";
import { DiseaseKnowledgeTabs } from "../components/ui/DiseaseKnowledgeTabs";
import { Skeleton } from "../components/ui/Skeleton";
import { env } from "../config/env";
import { filterCatalog, type AiScope, type Category } from "../features/disease-library/catalog";
import { DiseaseArtwork, DiseaseCard } from "../features/disease-library/DiseaseCard";
import { getDiseasePhoto } from "../features/disease-library/diseasePhotos";
import { LazyLeafInspector } from "../features/leaf-inspector/LazyLeafInspector";
import { useDiseases } from "../hooks/useDiseases";

const scopeFilters: { value: AiScope; label: string }[] = [
  { value: "tat-ca", label: "Tất cả" },
  { value: "ho-tro", label: "AI hỗ trợ" },
  { value: "tra-cuu", label: "Chỉ tra cứu" },
];
const filters: (Category | "Tất cả")[] = ["Tất cả", "Nấm", "Nấm giả", "Vi khuẩn", "Virus", "Khỏe mạnh", "Sâu hại", "Khác"];

export function LibraryPage() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<(typeof filters)[number]>("Tất cả");
  const [params, setParams] = useSearchParams();
  const search = useRef<HTMLInputElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const catalog = useDiseases();
  const scope = scopeFilters.find((item) => item.value === params.get("ai"))?.value ?? "tat-ca";
  const rows = filterCatalog(catalog.data ?? [], query, category, scope);
  const publicSupported = catalog.data?.filter((item) => item.modelSupported === true).length;
  const selectScope = (value: AiScope) => {
    const next = new URLSearchParams(params);
    if (value === "tat-ca") next.delete("ai");
    else next.set("ai", value);
    setParams(next, { replace: true });
  };
  const selected = catalog.data?.find((disease) => disease.id === params.get("benh"));
  const photo = selected && !selected.imageUrl ? getDiseasePhoto(selected.className) : undefined;
  const selectDisease = (id?: string) => {
    const next = new URLSearchParams(params);
    if (id) next.set("benh", id);
    else next.delete("benh");
    setParams(next, { replace: true });
  };

  return (
    <div className="shell space-y-6 py-8 sm:py-10">
      <header className="border-l-4 border-green-600 pl-4 sm:pl-5">
        <h1 className="page-title">Thư viện bệnh lá cà chua</h1>
        <p className="mt-2 max-w-3xl leading-7 text-secondary">Tra cứu triệu chứng, điều kiện phát sinh và hướng dẫn phòng ngừa theo từng nhóm tác nhân.</p>
        {env.mode === "mock" && <p className="mt-2 text-sm text-muted">Danh mục minh họa giao diện; các lớp chính thức phụ thuộc model được tích hợp.</p>}
      </header>
      <div className="panel flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-[350px]">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input ref={search} type="search" aria-label="Tìm bệnh" value={query} onChange={(event) => setQuery(event.target.value)}
            placeholder="Tìm tên bệnh tiếng Việt hoặc Anh…" className="h-11 w-full rounded-xl border border-line bg-paper pl-10 pr-12 text-sm placeholder:text-muted [&::-webkit-search-cancel-button]:appearance-none" />
          {query && <Button type="button" variant="ghost" size="icon" className="absolute right-0 top-0" aria-label="Xóa nội dung tìm kiếm" onClick={() => { setQuery(""); search.current?.focus(); }}><X /></Button>}
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Lọc theo nhóm tác nhân">
          {filters.filter((item) => (item !== "Khác" && item !== "Sâu hại") || catalog.data?.some((row) => row.category === item)).map((item) => (
            <button key={item} type="button" onClick={() => setCategory(item)} aria-pressed={category === item}
              className="min-h-11 rounded-full border border-line bg-white px-3 text-sm font-semibold text-secondary transition-colors hover:bg-mist aria-pressed:border-forest aria-pressed:bg-forest aria-pressed:text-white">{item}</button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <label htmlFor="scope-filter" className="text-sm font-semibold">Phạm vi AI</label>
        <select id="scope-filter" value={scope} onChange={(event) => selectScope(scopeFilters.find((item) => item.value === event.target.value)?.value ?? "tat-ca")}
          className="min-h-11 rounded-lg border border-line bg-white px-3 text-sm text-ink">
          {scopeFilters.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
        </select>
        {catalog.isSuccess && <p className="text-sm text-secondary">{publicSupported}/{catalog.data.length} mục công khai có AI hỗ trợ.</p>}
      </div>
      {catalog.isPending && <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" role="status" aria-label="Đang tải thư viện">{Array.from({ length: 6 }, (_, i) => <Skeleton className="h-72 bg-line" key={i} />)}</div>}
      {catalog.isError && <div className="panel p-6 text-center" role="alert"><p className="mb-3 font-semibold">Không tải được thư viện bệnh</p><Button type="button" variant="secondary" onClick={() => void catalog.refetch()}>Thử lại</Button></div>}
      {catalog.isSuccess && <p className="text-sm font-medium text-muted" role="status">{rows.length} mục phù hợp</p>}
      {catalog.isSuccess && (rows.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((disease) => (
            <DiseaseCard key={disease.id} disease={disease} onSelect={(trigger) => {
              opener.current = trigger;
              selectDisease(disease.id);
            }} />
          ))}
        </div>
      ) : (
        <section className="panel px-5 py-10 text-center">
          <BookOpen className="mx-auto mb-3 size-7 text-muted" aria-hidden="true" />
          <h2 className="font-bold">{catalog.data.length ? "Không tìm thấy bệnh phù hợp" : "Thư viện chưa có mục công khai"}</h2>
          {catalog.data.length > 0 && <Button type="button" variant="secondary" className="mt-4" onClick={() => { setQuery(""); setCategory("Tất cả"); selectScope("tat-ca"); }}>Xóa bộ lọc</Button>}
        </section>
      ))}

      <section className="space-y-3 pt-4" aria-labelledby="viewer-title">
        <h2 id="viewer-title" className="section-title">Quan sát dấu hiệu trên mô hình 3D</h2>
        <LazyLeafInspector />
      </section>

      <Dialog.Root open={!!selected} onOpenChange={(open) => { if (!open) selectDisease(); }}>
        {selected && (
          <DialogFrame wide title={selected.info.displayNameVi} description={`${selected.info.displayNameEn} · ${selected.category}`}
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              (opener.current?.isConnected ? opener.current : search.current)?.focus({ preventScroll: !!opener.current?.isConnected });
            }}>
            <div className="grid min-w-0 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
              <figure className="min-w-0 border-b border-line bg-paper p-3 sm:p-4 md:border-r md:border-b-0">
                <div className="h-[clamp(8rem,22dvh,13rem)] overflow-hidden rounded-xl bg-mist md:h-[clamp(12rem,42dvh,22rem)]"><DiseaseArtwork disease={selected} fit="contain" /></div>
                <figcaption className="mt-2 text-xs leading-5 text-muted">
                  {photo ? <>{photo.caption ?? "Ảnh tham khảo"} · <a href={photo.source} target="_blank" rel="noreferrer" className="font-semibold text-forest underline">{photo.author}, {photo.license}</a></> : selected.imageUrl ? "Ảnh tham khảo từ thư viện" : "Minh họa lá cà chua"}
                </figcaption>
              </figure>
              <div className="min-w-0">
                {selected.modelSupported === false && <p className="m-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm leading-6 text-amber-950">
                  Chỉ hỗ trợ tra cứu. {selected.info.displayNameVi} hiện nằm ngoài phạm vi nhận diện của YOLO26-M.
                </p>}
                <DiseaseKnowledgeTabs key={selected.id} disease={selected.info} conditions={selected.conditions} />
              </div>
            </div>
          </DialogFrame>
        )}
      </Dialog.Root>
    </div>
  );
}
