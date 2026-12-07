import { useId, useRef, useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Dialog, DropdownMenu } from "radix-ui";
import { Ellipsis, Plus } from "lucide-react";
import { z } from "zod";
import { Button } from "../../components/ui/Button";
import { DialogFrame } from "../../components/ui/DialogFrame";
import { DiseaseKnowledgeTabs } from "../../components/ui/DiseaseKnowledgeTabs";
import { apiClient, apiError } from "../../services/apiClient";
import { DiseaseArtwork } from "../disease-library/DiseaseCard";
import { useAuth } from "../auth/authContext";
import { categories, categoryName, date, disease, paged, useAdmin, useAdminForbidden, type AdminDisease } from "./adminApi";
import { Empty, Field, Heading, Pagination, State, Table, cell, field } from "./AdminCommon";

const pageSchema = paged(disease);
const sections = [
  ["symptoms", "Triệu chứng"], ["causes", "Nguyên nhân"], ["conditions", "Điều kiện phát sinh"],
  ["treatment", "Hướng xử lý"], ["prevention", "Phòng ngừa"],
] as const;
const source = z.object({ title: z.string().trim().min(1).max(200), url: z.httpUrl().max(2048) });
const input = z.object({
  className: z.string().trim().min(1).max(100).regex(/^[a-zA-Z0-9_-]+$/),
  displayNameVi: z.string().trim().min(1).max(150), displayNameEn: z.string().trim().min(1).max(150),
  category: categories, description: z.string().trim().min(1).max(5000),
  imageUrl: z.httpUrl().max(2048).nullable(), isPublished: z.boolean(),
  symptoms: z.array(z.string().max(1000)).max(25), causes: z.array(z.string().max(1000)).max(25),
  conditions: z.array(z.string().max(1000)).max(25), treatment: z.array(z.string().max(1000)).max(25),
  prevention: z.array(z.string().max(1000)).max(25), referenceSources: z.array(source).max(25),
}).refine((value) => !value.isPublished || value.referenceSources.length > 0);
type DiseaseInput = z.infer<typeof input>;

function artwork(item: AdminDisease) {
  return { ...item, category: categoryName[item.category] };
}

function DiseaseEditor({ row, owner, done }: { row: AdminDisease | null; owner: string; done: () => void }) {
  const empty = {
    className: row?.className ?? "", category: row?.category ?? "other", displayNameVi: row?.info.displayNameVi ?? "",
    displayNameEn: row?.info.displayNameEn ?? "", description: row?.info.description ?? "", imageUrl: row?.imageUrl ?? "",
    isPublished: row?.isPublished ?? false, symptoms: row?.info.symptoms.join("\n") ?? "", causes: row?.info.causes.join("\n") ?? "",
    conditions: row?.conditions.join("\n") ?? "", treatment: row?.info.treatment.join("\n") ?? "",
    prevention: row?.info.prevention.join("\n") ?? "",
  } satisfies Record<string, string | boolean>;
  const [draft, setDraft] = useState(empty);
  const [references, setReferences] = useState(row?.info.referenceSources ?? []);
  const [preview, setPreview] = useState(false);
  const [tab, setTab] = useState("overview");
  const [error, setError] = useState("");
  const { isCurrentAccount } = useAuth();
  const formId = useId();
  const onForbidden = useAdminForbidden(owner);
  const save = useMutation({
    mutationKey: ["private", owner, "admin", "disease-edit"],
    mutationFn: async (data: DiseaseInput) => {
      const expectedAccount = owner;
      const response = row ? await apiClient.put(`/admin/diseases/${row.id}`, data, { expectedAccount })
        : await apiClient.post("/admin/diseases", data, { expectedAccount });
      return disease.parse(response.data);
    },
    onSuccess: () => { if (isCurrentAccount(owner)) done(); },
    onError: onForbidden,
  });
  const arrayFields = Object.fromEntries(sections.map(([key]) => [key, draft[key].split("\n").map((line) => line.trim()).filter(Boolean)]));
  const parsed = input.safeParse({ ...draft, ...arrayFields, imageUrl: draft.imageUrl.trim() || null, referenceSources: references });
  function submit(event: FormEvent) {
    event.preventDefault();
    if (!parsed.success) {
      setError("Kiểm tra tên, mã lớp, URL và các mục nội dung. Bản công khai cần ít nhất một nguồn tham khảo hợp lệ.");
      return;
    }
    setError("");
    save.mutate(parsed.data);
  }
  return <DialogFrame title={row ? "Chỉnh sửa mục kiến thức" : "Thêm mục kiến thức"}
    description={row?.modelSupported ? "Mã lớp được khóa bởi artifact YOLO26-M." : "Thông tin sẽ xuất hiện trong thư viện khi được công khai."} wide footer={<div className="flex flex-wrap justify-end gap-2">
        <Dialog.Close asChild><Button type="button" variant="ghost" disabled={save.isPending}>Hủy</Button></Dialog.Close>
        <Button type="button" variant="secondary" onClick={() => {
          if (!preview && !parsed.success) { setError("Hoàn tất các trường bắt buộc và nguồn tham khảo trước khi xem trước."); return; }
          setError(""); setPreview(!preview);
        }}>{preview ? "Quay lại chỉnh sửa" : "Xem trước"}</Button>
        <Button type="submit" form={formId} disabled={save.isPending}>{save.isPending ? "Đang lưu…" : "Lưu mục kiến thức"}</Button>
      </div>}>
    <form id={formId} className="space-y-4 p-4 sm:p-6" onSubmit={submit}>
      <div className={preview ? "hidden" : "space-y-4"}>
        <fieldset className="grid min-w-0 gap-3 rounded-xl border border-line p-3 sm:grid-cols-2">
          <legend className="px-1 text-sm font-semibold">Thông tin cơ bản</legend>
        <Field label="Tên tiếng Việt"><input required maxLength={150} className={field} value={draft.displayNameVi} onChange={(event) => setDraft({ ...draft, displayNameVi: event.target.value })} /></Field>
        <Field label="Tên tiếng Anh"><input required maxLength={150} className={field} value={draft.displayNameEn} onChange={(event) => setDraft({ ...draft, displayNameEn: event.target.value })} /></Field>
        <Field label="Class key"><input required maxLength={100} readOnly={row?.modelSupported}
          className={`${field} read-only:bg-paper`} value={draft.className} onChange={(event) => setDraft({ ...draft, className: event.target.value })} /></Field>
        <Field label="Nhóm tác nhân"><select className={field} disabled={row?.className === "healthy"} value={draft.category} onChange={(event) => setDraft({ ...draft, category: categories.parse(event.target.value) })}>
          {categories.options.map((key) => <option key={key} value={key}>{categoryName[key]}</option>)}
        </select></Field>
        <div className="sm:col-span-2"><Field label="Mô tả"><textarea required maxLength={5000} rows={3} className={field} value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} /></Field></div>
        </fieldset>
        {[
          { title: "Triệu chứng và nguyên nhân", fields: sections.slice(0, 2) },
          { title: "Điều kiện phát sinh", fields: sections.slice(2, 3) },
          { title: "Hướng xử lý và phòng ngừa", fields: sections.slice(3) },
        ].map(({ title, fields }) => <fieldset key={title} className="grid min-w-0 gap-3 rounded-xl border border-line p-3 sm:grid-cols-2">
          <legend className="px-1 text-sm font-semibold">{title}</legend>
          {fields.map(([key, label]) => <Field key={key} label={`${label} (mỗi mục một dòng)`}><textarea rows={3} className={field}
            value={draft[key]} onChange={(event) => setDraft({ ...draft, [key]: event.target.value })} /></Field>)}
        </fieldset>)}
        <fieldset className="min-w-0 space-y-3 rounded-xl border border-line p-3">
          <legend className="px-1 text-sm font-semibold">Hình ảnh và nguồn tham khảo</legend>
          <Field label="URL ảnh tham khảo"><input type="url" maxLength={2048} className={field} value={draft.imageUrl} onChange={(event) => setDraft({ ...draft, imageUrl: event.target.value })} /></Field>
          {references.map((item, index) => <div key={index} className="grid min-w-0 gap-2 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
            <Field label={`Tiêu đề nguồn ${index + 1}`}><input required maxLength={200} className={field} value={item.title}
              onChange={(event) => setReferences((current) => current.map((entry, indexOfEntry) => index === indexOfEntry ? { ...entry, title: event.target.value } : entry))} /></Field>
            <Field label={`URL nguồn ${index + 1}`}><input required type="url" maxLength={2048} className={field} value={item.url}
              onChange={(event) => setReferences((current) => current.map((entry, indexOfEntry) => index === indexOfEntry ? { ...entry, url: event.target.value } : entry))} /></Field>
            <Button type="button" variant="ghost" onClick={() => setReferences((current) => current.filter((_, position) => position !== index))}>Bỏ nguồn</Button>
          </div>)}
          <Button type="button" variant="secondary" disabled={references.length >= 25}
            onClick={() => setReferences([...references, { title: "", url: "" }])}>Thêm nguồn</Button>
        </fieldset>
        <fieldset className="rounded-xl border border-line px-3">
          <legend className="px-1 text-sm font-semibold">Trạng thái công khai</legend>
          <label className="flex min-h-11 items-center gap-2 text-sm font-semibold">
          <input type="checkbox" checked={draft.isPublished} onChange={(event) => setDraft({ ...draft, isPublished: event.target.checked })} /> Công khai trong thư viện
          </label>
        </fieldset>
      </div>
      {preview && parsed.success && <div className="panel overflow-hidden" aria-label="Xem trước thư viện">
        <header className="space-y-1 p-4"><p className="text-xs font-semibold text-forest">{categoryName[parsed.data.category]}</p>
          <h2 className="text-lg font-bold">{parsed.data.displayNameVi}</h2><p className="text-sm text-secondary">{parsed.data.displayNameEn}</p></header>
        <div className="h-40 bg-mist"><DiseaseArtwork fit="contain" disease={{ ...parsed.data, category: categoryName[parsed.data.category], id: row?.id ?? "", info: parsed.data }} /></div>
        <DiseaseKnowledgeTabs disease={parsed.data} conditions={parsed.data.conditions} value={tab} onValueChange={setTab} />
      </div>}
      {(error || save.isError) && <p role="alert" className="text-sm text-alert">{error || apiError(save.error)}</p>}

    </form>
  </DialogFrame>;
}

const itemClass = "min-h-10 cursor-pointer rounded-lg px-3 py-2 text-sm outline-none data-[highlighted]:bg-mist";

export function AdminDiseases() {
  const { session, isCurrentAccount } = useAuth();
  const owner = session?.user.id ?? "";
  const cache = useQueryClient();
  const [term, setTerm] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [published, setPublished] = useState("");
  const [supported, setSupported] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<{ action: "edit"; row: AdminDisease | null } | { action: "archive"; row: AdminDisease }>();
  const trigger = useRef<HTMLButtonElement>(null);
  const query = useAdmin("diseases", pageSchema, { page, query: search || undefined, category: category || undefined,
    published: published || undefined, supported: supported || undefined });
  function done() {
    setSelected(undefined);
    void cache.invalidateQueries({ queryKey: ["private", owner, "admin", "diseases"] });
    void cache.invalidateQueries({ queryKey: ["disease-catalog"] });
  }
  const onForbidden = useAdminForbidden(owner);
  const archive = useMutation({
    mutationKey: ["private", owner, "admin", "disease-archive"],
    mutationFn: (id: string) => apiClient.delete(`/admin/diseases/${id}`, { expectedAccount: owner }),
    onSuccess: () => { if (isCurrentAccount(owner)) done(); },
    onError: onForbidden,
  });
  return <>
    <Heading title="Danh mục bệnh"><Button onClick={(event) => { trigger.current = event.currentTarget; setSelected({ action: "edit", row: null }); }}><Plus /> Thêm mục</Button></Heading>
    <form className="panel flex flex-wrap items-end gap-3 p-4" onSubmit={(event) => { event.preventDefault(); setSearch(term.trim()); setPage(1); }}>
      <Field label="Tên hoặc mã lớp"><input className={field} type="search" maxLength={120} value={term} onChange={(event) => setTerm(event.target.value)} /></Field>
      <Field label="Nhóm tác nhân"><select className={field} value={category} onChange={(event) => { setCategory(event.target.value); setPage(1); }}>
        <option value="">Tất cả</option>{categories.options.map((item) => <option key={item} value={item}>{categoryName[item]}</option>)}
      </select></Field>
      <Field label="Công khai"><select className={field} value={published} onChange={(event) => { setPublished(event.target.value); setPage(1); }}>
        <option value="">Tất cả</option><option value="true">Công khai</option><option value="false">Chưa công khai</option>
      </select></Field>
      <Field label="Hỗ trợ model"><select className={field} value={supported} onChange={(event) => { setSupported(event.target.value); setPage(1); }}>
        <option value="">Tất cả</option><option value="true">YOLO26-M</option><option value="false">Chỉ tra cứu</option>
      </select></Field>
      <Button>Tìm kiếm</Button>
    </form>
    <State query={query}>{query.data && <>
      {query.data.items.length === 0 ? <Empty>Không tìm thấy mục kiến thức phù hợp.</Empty> : <Table label="Danh mục bệnh" headers={["Mục kiến thức", "Nhóm", "Phạm vi", "Hiển thị", "Cập nhật", ""]}>
        {query.data.items.map((item) => <tr key={item.id}>
          <td className={cell}><div className="flex min-w-52 items-center gap-3">
            <div className="size-12 shrink-0 overflow-hidden rounded-lg bg-mist"><DiseaseArtwork disease={artwork(item)} /></div>
            <div><p className="font-semibold">{item.info.displayNameVi}</p><p className="text-xs text-secondary">{item.info.displayNameEn}</p>
              <code className="text-xs text-secondary">{item.className}</code></div>
          </div></td>
          <td className={`${cell} whitespace-nowrap`}>{categoryName[item.category]}</td>
          <td className={`${cell} whitespace-nowrap`}>{item.modelSupported ? "YOLO26-M" : "Chỉ tra cứu"}</td>
          <td className={`${cell} whitespace-nowrap`}>{item.isPublished ? "Công khai" : "Chưa công khai"}</td>
          <td className={`${cell} whitespace-nowrap`}>{date(item.updatedAt)}</td>
          <td className={cell}><DropdownMenu.Root><DropdownMenu.Trigger asChild>
            <Button size="icon" variant="ghost" aria-label={`Thao tác ${item.info.displayNameVi}`} onFocus={(event) => { trigger.current = event.currentTarget; }}><Ellipsis /></Button>
          </DropdownMenu.Trigger><DropdownMenu.Portal><DropdownMenu.Content align="end" className="panel z-50 p-1 shadow-lg">
            <DropdownMenu.Item className={itemClass} onSelect={() => setSelected({ action: "edit", row: item })}>Chỉnh sửa</DropdownMenu.Item>
            {item.isPublished && <DropdownMenu.Item className={itemClass} onSelect={() => { archive.reset(); setSelected({ action: "archive", row: item }); }}>Ngừng công khai</DropdownMenu.Item>}
          </DropdownMenu.Content></DropdownMenu.Portal></DropdownMenu.Root></td>
        </tr>)}
      </Table>}
      <Pagination result={query.data} onPage={setPage} />
    </>}</State>
    <Dialog.Root open={!!selected} onOpenChange={(open) => { if (!open && !archive.isPending) { setSelected(undefined); requestAnimationFrame(() => trigger.current?.focus()); } }}>
      {selected?.action === "edit" && <DiseaseEditor row={selected.row} owner={owner} done={done} />}
      {selected?.action === "archive" && <DialogFrame title="Ngừng công khai?" description={`${selected.row.info.displayNameVi} sẽ được ẩn khỏi thư viện. Lịch sử đã lưu tiếp tục dùng dữ liệu nhận diện gốc.`}>
        <div className="space-y-3 p-5">
          {archive.isError && <p role="alert" className="text-sm text-alert">{apiError(archive.error)}</p>}
          <div className="flex justify-end gap-2"><Dialog.Close asChild><Button variant="ghost" disabled={archive.isPending}>Hủy</Button></Dialog.Close>
            <Button disabled={archive.isPending} onClick={() => archive.mutate(selected.row.id)}>Xác nhận ngừng công khai</Button></div>
        </div>
      </DialogFrame>}
    </Dialog.Root>
  </>;
}
