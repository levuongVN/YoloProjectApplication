import { Leaf } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "../../components/ui/Button";
import { LeafIllustration } from "../../components/ui/LeafIllustration";
import type { CatalogDisease } from "./catalog";

export function DiseaseArtwork({ disease }: { disease: CatalogDisease }) {
  if (disease.imageUrl) return <img src={disease.imageUrl} alt={`Ảnh tham khảo: ${disease.info.displayNameVi}`} loading="lazy" className="size-full object-cover" />;
  if (disease.visual) return <LeafIllustration type={disease.visual} decorative />;
  return <div className="grid size-full place-items-center text-forest"><Leaf className="size-10" aria-hidden="true" /></div>;
}

export function DiseaseCard({ disease, onSelect }: { disease: CatalogDisease; onSelect?: () => void }) {
  return (
    <article className="panel group flex h-full min-w-0 flex-col overflow-hidden transition-colors hover:border-green-300">
      <div className="aspect-[16/10] overflow-hidden border-b border-line bg-paper">
        <div className="size-full transition-transform group-hover:scale-[1.015]"><DiseaseArtwork disease={disease} /></div>
      </div>
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <p className="mb-2 self-start rounded-md bg-mist px-2 py-1 text-xs font-semibold text-forest">{disease.category}</p>
        <h3 className="text-base leading-6 font-bold">{disease.info.displayNameVi}</h3>
        <p className="mt-0.5 text-xs text-muted">{disease.info.displayNameEn}</p>
        <p className="mt-2 line-clamp-3 flex-1 text-sm leading-6 text-secondary">{disease.info.description}</p>
        {onSelect ? (
          <Button type="button" variant="secondary" className="mt-4 w-full" onClick={onSelect} aria-label={`Xem chi tiết ${disease.info.displayNameVi}`}>Xem chi tiết</Button>
        ) : (
          <Button asChild variant="secondary" className="mt-4 w-full"><Link to={`/thu-vien-benh?benh=${encodeURIComponent(disease.id)}`} aria-label={`Xem chi tiết ${disease.info.displayNameVi}`}>Xem chi tiết</Link></Button>
        )}
      </div>
    </article>
  );
}
