import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { Button } from "../../components/ui/Button";
import { apiError } from "../../services/apiClient";
import { updateProfile } from "../../services/accountService";
import { PasswordField } from "./AuthPages";
import { useAuth } from "./authContext";
import { authClient, signOutAccount } from "./supabase";
import { useProfile } from "./useProfile";

export function ProfilePage() {
  const { session } = useAuth();
  const profile = useProfile();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [passwordIssue, setPasswordIssue] = useState("");
  const [changing, setChanging] = useState(false);
  const update = useMutation({
    mutationFn: (name: string) => updateProfile(name, profile.data?.avatarUrl ?? null),
    onSuccess: (data) => {
      queryClient.setQueryData(["private", data.id, "profile"], data);
      toast.success("Đã cập nhật hồ sơ.");
    },
  });
  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const password = String(data.get("password") ?? "");
    setPasswordIssue("");
    if (password !== data.get("confirmation")) { setPasswordIssue("Mật khẩu xác nhận chưa khớp."); return; }
    setChanging(true);
    try {
      const client = await authClient();
      const { error } = await client.auth.updateUser({ password, current_password: String(data.get("current") ?? "") });
      if (error) throw error;
      form.reset();
      toast.success("Đã đổi mật khẩu.");
    } catch {
      setPasswordIssue("Chưa đổi được mật khẩu. Hãy kiểm tra mật khẩu hiện tại hoặc đăng nhập lại.");
    } finally { setChanging(false); }
  }
  return (
    <section className="workbench space-y-5 py-8 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="page-title">Hồ sơ cá nhân</h1>
        <Button type="button" variant="secondary" onClick={() => {
          void signOutAccount().then(() => navigate("/", { replace: true }))
            .catch(() => toast.error("Chưa thể đăng xuất. Vui lòng thử lại."));
        }}>Đăng xuất</Button>
      </div>
      {profile.isPending && <p role="status">Đang tải hồ sơ…</p>}
      {profile.isError && <div className="panel space-y-3 p-5" role="alert"><p>{apiError(profile.error)}</p>
        <Button onClick={() => void profile.refetch()}>Thử lại</Button></div>}
      {profile.data && (
        <form className="panel space-y-4 p-5" onSubmit={(event) => {
          event.preventDefault();
          const fullName = String(new FormData(event.currentTarget).get("fullName") ?? "").trim();
          if (fullName) update.mutate(fullName);
        }}>
          <h2 className="section-title">Thông tin tài khoản</h2>
          <label className="block text-sm font-semibold">Họ và tên
            <input name="fullName" required maxLength={150} defaultValue={profile.data.fullName ?? ""}
              className="mt-2 block h-11 w-full rounded-xl border border-line px-3" />
          </label>
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div><dt className="text-muted">Email</dt><dd className="wrap-anywhere">{session?.user.email}</dd></div>
            <div><dt className="text-muted">Ngày tạo tài khoản</dt><dd>{new Date(profile.data.createdAt).toLocaleDateString("vi-VN")}</dd></div>
          </dl>
          {update.isError && <p role="alert" className="text-sm text-alert">{apiError(update.error)}</p>}
          <Button type="submit" disabled={update.isPending}>{update.isPending ? "Đang cập nhật…" : "Cập nhật hồ sơ"}</Button>
        </form>
      )}
      <form className="panel space-y-4 p-5" onSubmit={(event) => void changePassword(event)}>
        <h2 className="section-title">Đổi mật khẩu</h2>
        <PasswordField name="current" label="Mật khẩu hiện tại" autoComplete="current-password" minLength={1} />
        <PasswordField label="Mật khẩu mới" />
        <PasswordField label="Xác nhận mật khẩu mới" name="confirmation" />
        {passwordIssue && <p role="alert" className="text-sm text-alert">{passwordIssue}</p>}
        <Button type="submit" variant="secondary" disabled={changing}>{changing ? "Đang cập nhật…" : "Đổi mật khẩu"}</Button>
      </form>
    </section>
  );
}
