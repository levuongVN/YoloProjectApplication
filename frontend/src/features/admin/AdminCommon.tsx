import type { ReactNode } from "react";
import { Button } from "../../components/ui/Button";
import { Skeleton } from "../../components/ui/Skeleton";
import { apiError } from "../../services/apiClient";

export const field = "block min-h-11 w-full min-w-0 rounded-xl border border-line bg-white px-3 py-2 text-sm";
export const cell = "px-4 py-3 align-middle";

export function Heading({ title, children }: { title: string; children?: ReactNode }) {
  return <header className="flex flex-wrap items-end justify-between gap-4"><h1 className="page-title">{title}</h1>{children}</header>;
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="grid min-w-0 gap-1.5 text-sm font-semibold text-secondary">{label}{children}</label>;
}

export function State({ query, children }: {
  query: { isPending: boolean; isError: boolean; error: unknown; refetch: () => unknown }; children: ReactNode;
}) {
  if (query.isPending) return <div role="status" aria-label="Đang tải dữ liệu quản trị" className="grid gap-3 sm:grid-cols-2">
    {[0, 1, 2, 3].map((item) => <Skeleton key={item} className="h-24 bg-line" />)}
    </div>;
  if (query.isError) return <div role="alert" className="panel space-y-3 p-5"><p>{apiError(query.error)}</p>
    <Button type="button" variant="secondary" onClick={() => void query.refetch()}>Thử lại</Button></div>;
  return children;
}

export function Empty({ children = "Chưa có dữ liệu phù hợp." }: { children?: ReactNode }) {
  return <p className="panel px-4 py-10 text-center text-sm text-secondary" role="status">{children}</p>;
}

export function Table({ headers, label, children }: { headers: string[]; label: string; children: ReactNode }) {
  return <div tabIndex={0} role="region" aria-label={label} className="panel max-w-full overflow-x-auto">
    <table aria-label={label} className="w-full text-left text-sm">
      <thead className="border-b border-line bg-paper text-xs font-semibold text-secondary">
        <tr>{headers.map((heading) => <th className={`${cell} whitespace-nowrap`} key={heading} scope="col">{heading}</th>)}</tr>
      </thead><tbody className="divide-y divide-line">{children}</tbody>
    </table>
  </div>;
}

export function Pagination({ result, onPage }: { result: { page: number; pageSize: number; total: number }; onPage: (page: number) => void }) {
  const pages = Math.max(1, Math.ceil(result.total / result.pageSize));
  return <nav aria-label="Phân trang" className="flex flex-wrap items-center justify-between gap-2 text-sm text-secondary">
    <p>{result.total} mục · Trang {result.page}/{pages}</p>
    <div className="flex gap-2">
      <Button variant="secondary" disabled={result.page <= 1} onClick={() => onPage(result.page - 1)}>Trang trước</Button>
      <Button variant="secondary" disabled={result.page >= pages} onClick={() => onPage(result.page + 1)}>Trang sau</Button>
    </div>
  </nav>;
}
