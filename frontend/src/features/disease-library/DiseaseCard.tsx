import { ArrowUpRight, Leaf } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "../../components/ui/Button";
import { LeafIllustration } from "../../components/ui/LeafIllustration";
import type { CatalogDisease } from "./catalog";
import { getDiseasePhoto } from "./diseasePhotos";

export function DiseaseArtwork({ disease, fit = "cover" }: { disease: CatalogDisease; fit?: "cover" | "contain" }) {
  const url = disease.imageUrl ?? getDiseasePhoto(disease.className)?.url;
  if (url) return <img src={url} alt={`Ảnh tham khảo: ${disease.info.displayNameVi}`} loading="lazy" decoding="async" className={`size-full ${fit === "contain" ? "object-contain" : "object-cover"}`} />;
  if (disease.visual) return <LeafIllustration type={disease.visual} decorative />;
  return <div className="flex size-full flex-col items-center justify-center gap-1 p-2 text-center text-xs font-semibold text-forest">
    <Leaf className="size-8" aria-hidden="true" /><span>Minh họa</span>
  </div>;
}

export function DiseaseCard({ disease, onSelect }: { disease: CatalogDisease; onSelect?: (trigger: HTMLButtonElement) => void }) {
  return (
    <article className="panel interactive-card group grid h-full min-w-0 grid-cols-[minmax(84px,32%)_1fr] overflow-hidden sm:flex sm:flex-col">
      <div className="relative overflow-hidden bg-mist sm:aspect-[16/10]">
        <div className="size-full transition-transform group-hover:scale-[1.015]"><DiseaseArtwork disease={disease} /></div>
      </div>
      <div className="flex min-w-0 flex-1 flex-col p-3 sm:p-5">
        <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
          <p className="rounded-full bg-mist px-2 py-1 text-xs font-semibold text-forest">{disease.category}</p>
          {disease.modelSupported !== undefined && <span className="rounded-full border border-line px-2 py-1 text-xs text-secondary">{disease.modelSupported ? "AI hỗ trợ nhận diện" : "Chỉ hỗ trợ tra cứu"}</span>}
        </div>
        <h3 className="text-sm leading-snug font-bold sm:text-base">{disease.info.displayNameVi}</h3>
        <p className="mt-0.5 text-xs text-muted">{disease.info.displayNameEn}</p>
        <p className="mt-2 line-clamp-2 flex-1 text-xs leading-5 text-secondary sm:line-clamp-3 sm:text-sm sm:leading-6">{disease.info.description}</p>
        {onSelect ? (
          <Button type="button" variant="ghost" className="mt-1.5 justify-start self-start px-1.5 text-forest sm:mt-3" onClick={(event) => onSelect(event.currentTarget)} aria-label={`Xem chi tiết ${disease.info.displayNameVi}`}>Xem chi tiết <ArrowUpRight /></Button>
        ) : (
          <Button asChild variant="ghost" className="mt-1.5 justify-start self-start px-1.5 text-forest sm:mt-3"><Link to={`/thu-vien-benh?benh=${encodeURIComponent(disease.id)}`} aria-label={`Xem chi tiết ${disease.info.displayNameVi}`}>Xem chi tiết <ArrowUpRight /></Link></Button>
        )}
      </div>
    </article>
  );
}
