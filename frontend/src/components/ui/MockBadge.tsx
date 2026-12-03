import { FlaskConical } from "lucide-react";

export function MockBadge({ compact = false }: { compact?: boolean }) {
  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/50 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900" role="status">
      <FlaskConical className="size-3.5" aria-hidden="true" />
      {compact ? "Bản mô phỏng" : "Chế độ mô phỏng – chưa sử dụng AI thật"}
    </div>
  );
}

