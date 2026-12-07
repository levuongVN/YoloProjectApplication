import { useRef, useState, type FormEvent } from "react";
import { Dialog } from "radix-ui";
import { Button } from "../../components/ui/Button";
import { DialogFrame } from "../../components/ui/DialogFrame";
import { AccountAvatar } from "../auth/AccountAvatar";
import { date, feedback, modeName, paged, profile, useAdmin, type AdminFeedback } from "./adminApi";
import { Empty, Field, Heading, Pagination, State, Table, cell, field } from "./AdminCommon";

const usersPage = paged(profile);
const feedbackPage = paged(feedback);

export function AdminUsers() {
  const [term, setTerm] = useState("");
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [page, setPage] = useState(1);
  const users = useAdmin("users", usersPage, { page, query: search || undefined, role: role || undefined });
  return <>
    <Heading title="Người dùng" />
    <form className="panel flex flex-wrap items-end gap-3 p-4" onSubmit={(event) => { event.preventDefault(); setSearch(term.trim()); setPage(1); }}>
      <Field label="Tên hoặc ID tài khoản"><input className={field} type="search" maxLength={120} value={term} onChange={(event) => setTerm(event.target.value)} /></Field>
      <Field label="Vai trò"><select className={field} value={role} onChange={(event) => { setRole(event.target.value); setPage(1); }}>
        <option value="">Tất cả</option><option value="admin">Quản trị viên</option><option value="user">Người dùng</option>
      </select></Field>
      <Button>Tìm kiếm</Button>
    </form>
    <State query={users}>{users.data && <>
      {users.data.items.length === 0 ? <Empty>Không tìm thấy tài khoản.</Empty> : <Table label="Danh sách tài khoản" headers={["Hồ sơ", "Vai trò", "Ngày tham gia", "Cập nhật"]}>
        {users.data.items.map((item) => <tr key={item.id}>
          <td className={cell}><div className="flex items-center gap-3"><AccountAvatar name={item.fullName} className="size-9 shrink-0" />
            <div><p className="max-w-64 break-words font-semibold">{item.fullName || "Chưa có tên"}</p><code className="break-all text-xs text-secondary">{item.id}</code></div></div></td>
          <td className={`${cell} whitespace-nowrap`}><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${item.role === "admin" ? "bg-mist text-forest" : "bg-paper text-secondary"}`}>{item.role === "admin" ? "Quản trị viên" : "Người dùng"}</span></td>
          <td className={`${cell} whitespace-nowrap`}>{date(item.createdAt)}</td><td className={`${cell} whitespace-nowrap`}>{date(item.updatedAt)}</td>
        </tr>)}
      </Table>}
      <Pagination result={users.data} onPage={setPage} />
    </>}</State>
  </>;
}

function ClassLabel({ label, code, empty }: { label: string | null; code: string | null; empty: string }) {
  return code ? <><p className="font-semibold">{label ?? "Mục kiến thức lịch sử"}</p><code className="break-all text-xs text-secondary">{code}</code></> : empty;
}

export function AdminFeedbackPage() {
  const [draft, setDraft] = useState({ query: "", from: "", to: "" });
  const [filters, setFilters] = useState<Record<string, string | undefined>>({});
  const [correct, setCorrect] = useState("");
  const [mode, setMode] = useState("model");
  const [page, setPage] = useState(1);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<AdminFeedback | null>(null);
  const detailTrigger = useRef<HTMLButtonElement>(null);
  const results = useAdmin("feedbacks", feedbackPage, { page, isCorrect: correct || undefined, mode: mode || undefined, ...filters });
  function submit(event: FormEvent) {
    event.preventDefault();
    if (draft.from && draft.to && draft.from > draft.to) { setError("Ngày bắt đầu phải trước hoặc bằng ngày kết thúc."); return; }
    const end = draft.to ? new Date(`${draft.to}T00:00:00Z`) : undefined;
    if (end) end.setUTCDate(end.getUTCDate() + 1);
    setError("");
    setFilters({ query: draft.query.trim() || undefined, from: draft.from ? `${draft.from}T00:00:00Z` : undefined, to: end?.toISOString() });
    setPage(1);
  }
  return <>
    <Heading title="Phản hồi nhận diện" />
    <form className="panel flex flex-wrap items-end gap-3 p-4" onSubmit={submit}>
      <Field label="Ghi chú, tên bệnh hoặc mã lớp"><input type="search" maxLength={120} className={field} value={draft.query} onChange={(event) => setDraft({ ...draft, query: event.target.value })} /></Field>
      <Field label="Đánh giá"><select className={field} value={correct} onChange={(event) => { setCorrect(event.target.value); setPage(1); }}>
        <option value="">Tất cả</option><option value="true">Đúng</option><option value="false">Chưa chính xác</option>
      </select></Field>
      <Field label="Chế độ"><select className={field} value={mode} onChange={(event) => { setMode(event.target.value); setPage(1); }}>
        <option value="model">Model thật</option><option value="mock">Mô phỏng</option><option value="">Tất cả</option>
      </select></Field>
      <Field label="Từ ngày (UTC)"><input type="date" className={field} value={draft.from} onChange={(event) => setDraft({ ...draft, from: event.target.value })} /></Field>
      <Field label="Đến ngày (UTC)"><input type="date" className={field} value={draft.to} onChange={(event) => setDraft({ ...draft, to: event.target.value })} /></Field>
      <Button>Áp dụng</Button>
      {error && <p role="alert" className="w-full text-sm text-alert">{error}</p>}
    </form>
    <State query={results}>{results.data && <>
      {results.data.items.length === 0 ? <Empty>Chưa có phản hồi phù hợp.</Empty> : <Table label="Phản hồi" headers={["Ngày gửi", "Kết quả", "Đánh giá", "Đề xuất", "Ghi chú", ""]}>
        {results.data.items.map((item) => <tr key={item.id}>
          <td className={`${cell} whitespace-nowrap`}>{date(item.createdAt)}</td>
          <td className={cell}><ClassLabel label={item.predictedLabel} code={item.predictedClass} empty="Chưa có lớp chính" /><small className="block text-secondary">{modeName[item.mode]} · {item.modelVersion}</small></td>
          <td className={`${cell} whitespace-nowrap`}>{item.isCorrect ? "Đúng" : "Chưa chính xác"}</td>
          <td className={cell}><ClassLabel label={item.suggestedLabel} code={item.suggestedClass} empty="—" /></td>
          <td className={cell}><p className="line-clamp-2 min-w-28 max-w-52 break-words">{item.comment || "—"}</p></td>
          <td className={cell}><Button variant="secondary" onClick={(event) => { detailTrigger.current = event.currentTarget; setSelected(item); }}>Chi tiết</Button></td>
        </tr>)}
      </Table>}
      <Pagination result={results.data} onPage={setPage} />
    </>}</State>
    <Dialog.Root open={!!selected} onOpenChange={(open) => { if (!open) setSelected(null); }}>
      {selected && <DialogFrame title="Chi tiết phản hồi" description={`${date(selected.createdAt)} · ${modeName[selected.mode]} · ${selected.modelVersion}`}
        onCloseAutoFocus={(event) => { event.preventDefault(); detailTrigger.current?.focus(); }}>
        <dl className="space-y-3 p-5 text-sm">
          <div><dt className="font-semibold">Mã kết quả</dt><dd className="break-all">{selected.predictionId}</dd></div>
          <div><dt className="font-semibold">Lớp chính</dt><dd><ClassLabel label={selected.predictedLabel} code={selected.predictedClass} empty="Chưa có" /></dd></div>
          <div><dt className="font-semibold">Đánh giá</dt><dd>{selected.isCorrect ? "Đúng" : "Chưa chính xác"}</dd></div>
          <div><dt className="font-semibold">Lớp đề xuất</dt><dd><ClassLabel label={selected.suggestedLabel} code={selected.suggestedClass} empty="Không xác định" /></dd></div>
          <div><dt className="font-semibold">Ghi chú</dt><dd className="whitespace-pre-wrap break-words">{selected.comment || "Chưa có ghi chú."}</dd></div>
        </dl>
      </DialogFrame>}
    </Dialog.Root>
  </>;
}
