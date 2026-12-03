import { lazy, Suspense } from "react";
import { LeafIllustration } from "../../components/ui/LeafIllustration";

const LeafInspector = lazy(() => import("./LeafInspector"));

export function LazyLeafInspector({ compact }: { compact?: boolean }) {
  return (
    <Suspense fallback={
      <div className="panel overflow-hidden" role="status">
        <p className="flex min-h-[3.75rem] items-center border-b border-line px-4 text-sm font-semibold">Đang chuẩn bị mô hình lá 3D…</p>
        <div className="h-[3.63rem] border-b border-line" aria-hidden="true" />
        <div className="aspect-[640/390]"><LeafIllustration type="early-blight" decorative /></div>
        <div className="h-[6.25rem] border-t border-line sm:h-[3.8rem]" aria-hidden="true" />
        {!compact && <div className="h-16 border-t border-line bg-paper" aria-hidden="true" />}
        <p className="border-t border-line px-4 py-3 text-xs leading-5 text-muted">Mô hình 3D minh họa triệu chứng bệnh trên lá cà chua. Kéo hoặc dùng phím mũi tên để xoay.</p>
      </div>
    }>
      <LeafInspector compact={compact} />
    </Suspense>
  );
}
