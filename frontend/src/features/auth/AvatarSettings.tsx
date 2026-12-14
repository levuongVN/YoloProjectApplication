import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Camera } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "../../components/ui/Button";
import { LocalImage } from "../../components/ui/LocalImage";
import { avatarKey, prepareAvatar, useAccountAvatar, writeAvatar } from "./avatarService";
import { useAuth } from "./authContext";

export function AvatarSettings({ owner }: { owner: string }) {
  const { isCurrentAccount } = useAuth();
  const query = useAccountAvatar(owner);
  const cache = useQueryClient();
  const selection = useRef(0);
  const [draft, setDraft] = useState<File>();
  const [preparing, setPreparing] = useState(false);
  const [issue, setIssue] = useState("");
  const [notice, setNotice] = useState("");
  const mutation = useMutation({
    mutationKey: ["private", owner, "avatar-write"],
    mutationFn: (image?: File) => writeAvatar(owner, image),
    onSuccess: (_, image) => {
      if (!isCurrentAccount(owner)) return;
      cache.setQueryData(avatarKey(owner), image ?? null);
      setDraft(undefined);
      setNotice(image ? "Đã cập nhật ảnh đại diện." : "Đã xóa ảnh đại diện.");
    },
  });

  return <section className="panel space-y-4 p-5">
    <h2 className="flex items-center gap-2 text-lg font-bold"><Camera className="size-5 text-forest" />Ảnh đại diện</h2>
    <label className="block text-sm font-semibold">Chọn ảnh đại diện
      <input className="mt-2 block max-w-full text-sm" type="file" accept="image/jpeg,image/png,image/webp"
        disabled={mutation.isPending} onChange={async (event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (!file) return;
          const latest = ++selection.current;
          setDraft(undefined); setIssue(""); setNotice(""); mutation.reset(); setPreparing(true);
          try {
            const image = await prepareAvatar(file);
            if (latest === selection.current && isCurrentAccount(owner)) setDraft(image);
          } catch (error) {
            if (latest === selection.current) setIssue(error instanceof Error && error.name === "Error"
              ? error.message : "Không đọc được ảnh đại diện.");
          } finally {
            if (latest === selection.current) setPreparing(false);
          }
        }} />
    </label>
    <p className="text-xs text-muted">JPEG, PNG hoặc WebP, tối đa 5 MB. Ảnh được cắt vuông từ tâm.</p>
    {draft && <div className="size-24 overflow-hidden rounded-full"><LocalImage file={draft} alt="Xem trước ảnh đại diện" /></div>}
    {issue && <p role="alert" className="text-sm text-alert">{issue}</p>}
    {query.isError && <Button type="button" variant="ghost" onClick={() => void query.refetch()}>Thử tải lại ảnh đại diện</Button>}
    {notice && <p role="status" className="text-sm text-forest">{notice}</p>}
    {mutation.isError && <p role="alert" className="text-sm text-alert">Chưa xác nhận được thay đổi. Bạn có thể thử lại.</p>}
    <div className="flex flex-wrap gap-2">
      <Button type="button" disabled={!draft || preparing || mutation.isPending} onClick={() => mutation.mutate(draft)}>
        {mutation.isPending ? "Đang cập nhật…" : "Lưu ảnh đại diện"}
      </Button>
      {query.data && <Button type="button" variant="danger" disabled={mutation.isPending || preparing}
        onClick={() => { setNotice(""); mutation.mutate(undefined); }}>Xóa ảnh đại diện</Button>}
    </div>
  </section>;
}
