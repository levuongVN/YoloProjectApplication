import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "../../components/ui/Button";
import { updateHistoryMetadata, type HistoryMetadata } from "../../services/accountService";
import { apiError } from "../../services/apiClient";
import { useAuth } from "../auth/authContext";

export function HistoryMetadataEditor({ id, initial, owner }: { id: string; owner: string; initial: HistoryMetadata }) {
  const [draft, setDraft] = useState(initial);
  const { isCurrentAccount } = useAuth();
  const cache = useQueryClient();
  const save = useMutation({
    mutationKey: ["private", owner, "history-metadata", id],
    mutationFn: () => updateHistoryMetadata(id, { title: draft.title?.trim() || null, personalNote: draft.personalNote?.trim() || null }, owner),
    onSuccess: (data) => {
      if (!isCurrentAccount(owner)) return;
      setDraft(data);
      cache.setQueryData(["private", owner, "report", id], (value: { item: object } | undefined) =>
        value && ({ ...value, item: { ...value.item, ...data } }));
      void cache.invalidateQueries({ queryKey: ["private", owner, "history"] });
    },
  });
  return <form className="panel space-y-4 p-4 sm:p-5" onSubmit={(event) => { event.preventDefault(); save.mutate(); }}>
    <h2 className="text-lg font-bold">Tiêu đề và ghi chú riêng</h2>
    <div className="grid gap-3 sm:grid-cols-[1fr_2fr]">
      <label className="text-sm font-semibold">Tiêu đề
        <input className="mt-1 block w-full rounded-lg border border-line px-3 py-2" maxLength={120}
          value={draft.title ?? ""} disabled={save.isPending}
          onChange={(event) => { save.reset(); setDraft({ ...draft, title: event.target.value }); }} />
      </label>
      <label className="text-sm font-semibold">Ghi chú cá nhân
        <textarea className="mt-1 block w-full rounded-lg border border-line px-3 py-2" rows={3} maxLength={1000}
          value={draft.personalNote ?? ""} disabled={save.isPending}
          onChange={(event) => { save.reset(); setDraft({ ...draft, personalNote: event.target.value }); }} />
      </label>
    </div>
    {save.isError && <p role="alert" className="text-sm text-alert">{apiError(save.error)}</p>}
    {save.isSuccess && <p role="status" className="text-sm text-forest">Đã lưu tiêu đề và ghi chú.</p>}
    <Button type="submit" variant="secondary" disabled={save.isPending}>
      {save.isPending ? "Đang lưu…" : "Lưu tiêu đề và ghi chú"}
    </Button>
  </form>;
}
