import { lazy, Suspense } from "react";
import { LeafIllustration } from "../../components/ui/LeafIllustration";

const LeafInspector = lazy(() => import("./LeafInspector"));

export function LazyLeafInspector({ compact }: { compact?: boolean }) {
  return (
    <Suspense fallback={
      <div className="panel overflow-hidden" role="status">
        <p className="border-b border-line px-4 py-3 text-sm font-semibold">Đang chuẩn bị mô hình lá 3D…</p>
        <div className="aspect-[640/390]"><LeafIllustration type="early-blight" decorative /></div>
      </div>
    }>
      <LeafInspector compact={compact} />
    </Suspense>
  );
}
