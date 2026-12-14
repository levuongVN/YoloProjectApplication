import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowUpRight, CalendarDays, History, LockKeyhole, LogOut, UserRound } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "../../components/ui/Button";
import { apiError } from "../../services/apiClient";
import { updateProfile } from "../../services/accountService";
import { PasswordField, passwordHint } from "./AuthPages";
import { AccountAvatar } from "./AccountAvatar";
import { AvatarSettings } from "./AvatarSettings";
import { EmailSettings } from "./EmailSettings";
import { Skeleton } from "../../components/ui/Skeleton";
import { useAuth } from "./authContext";
import { authClient, signOutAccount } from "./supabase";
import { useProfile } from "./useProfile";

export function ProfilePage() {
  const { session, isCurrentAccount } = useAuth();
  const profile = useProfile();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [passwordIssue, setPasswordIssue] = useState("");
  const [changing, setChanging] = useState(false);
  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const [nameIssue, setNameIssue] = useState("");
  const name = profile.data?.fullName ?? "";
  const update = useMutation({
    mutationKey: ["private", session?.user.id, "profile"],
    mutationFn: (name: string) => updateProfile(name, null, session?.user.id),
    onSuccess: (data) => {
      if (!isCurrentAccount(data.id)) return;
      queryClient.setQueryData(["private", data.id, "profile"], data);
      setNameDraft(null);
      toast.success("Đã cập nhật hồ sơ.");
    },
  });
  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const owner = session?.user.id;
    if (!owner || changing) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const password = String(data.get("password") ?? "");
    setPasswordIssue("");
    if (password !== data.get("confirmation")) { setPasswordIssue("Mật khẩu xác nhận chưa khớp."); return; }
    setChanging(true);
    try {
      const client = await authClient();
      const { data: current } = await client.auth.getSession();
      if (current.session?.user.id !== owner) throw new Error("Account changed");
      const { error } = await client.auth.updateUser({ password, current_password: String(data.get("current") ?? "") });
      if (error) throw error;
      if (!isCurrentAccount(owner)) return;
      form.reset();
      toast.success("Đã đổi mật khẩu.");
    } catch {
      setPasswordIssue("Chưa đổi được mật khẩu. Hãy kiểm tra mật khẩu hiện tại hoặc đăng nhập lại.");
    } finally { setChanging(false); }
  }
  return (
    <section className="shell space-y-6 py-8 sm:py-10">
      <header>
        <h1 className="page-title">Hồ sơ cá nhân</h1>
        <p className="mt-2 text-sm leading-6 text-secondary">Quản lý thông tin cá nhân và bảo mật tài khoản TomatoCare AI.</p>
      </header>
      <div className="grid items-start gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <aside className="panel botanical-hero min-w-0 space-y-4 p-5 sm:p-6">
          <AccountAvatar name={name} owner={session?.user.id} className="size-16 border border-green-200 bg-white text-xl" />
          <div>
            {profile.isPending ? <Skeleton className="h-6 w-32" /> : <h2 className="wrap-anywhere text-lg font-bold">{name || "Tài khoản TomatoCare AI"}</h2>}
            <p className="mt-1 wrap-anywhere text-sm text-secondary">{session?.user.email}</p>
            {profile.data?.role === "admin" && <p className="mt-2 inline-block rounded-full bg-white px-2 py-1 text-xs font-semibold text-forest">Quản trị viên</p>}
          </div>
          {profile.data && <p className="flex gap-2 text-sm text-secondary"><CalendarDays className="size-4" aria-hidden="true" /> Tham gia ngày {new Date(profile.data.createdAt).toLocaleDateString("vi-VN")}</p>}
          <div className="flex flex-wrap gap-2 border-t border-green-200 pt-4">
            <Button asChild variant="secondary"><Link to="/lich-su"><History /> Lịch sử <ArrowUpRight /></Link></Button>
            <Button type="button" variant="ghost" onClick={() => {
              void signOutAccount().then(() => navigate("/", { replace: true }))
                .catch(() => toast.error("Chưa thể đăng xuất. Vui lòng thử lại."));
            }}><LogOut /> Đăng xuất</Button>
          </div>
        </aside>
        <div className="min-w-0 space-y-5">
      {profile.isPending && <div role="status" aria-label="Đang tải hồ sơ" className="panel p-5"><Skeleton className="h-28" /></div>}
      {profile.isError && <div className="panel space-y-3 p-5" role="alert"><p>{apiError(profile.error)}</p>
        <Button onClick={() => void profile.refetch()}>Thử lại</Button></div>}
      {profile.data && (
        <form className="panel space-y-4 p-5" onSubmit={(event) => {
          event.preventDefault();
          const fullName = (nameDraft ?? name).trim();
          setNameIssue(fullName ? "" : "Vui lòng nhập họ và tên.");
          if (fullName) update.mutate(fullName);
        }}>
          <h2 className="flex items-center gap-2 text-lg font-bold"><UserRound className="size-5 text-forest" />Thông tin tài khoản</h2>
          <label className="block text-sm font-semibold">Họ và tên
            <input name="fullName" required maxLength={150} autoComplete="name" value={nameDraft ?? name}
              onChange={(event) => { setNameDraft(event.target.value); setNameIssue(""); update.reset(); }}
              aria-invalid={!!nameIssue} aria-describedby={nameIssue ? "profile-name-issue" : undefined}
              className="mt-2 block h-11 w-full rounded-xl border border-line px-3" />
          </label>
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div><dt className="text-muted">Email</dt><dd className="wrap-anywhere">{session?.user.email}</dd></div>
            <div><dt className="text-muted">Ngày tạo tài khoản</dt><dd>{new Date(profile.data.createdAt).toLocaleDateString("vi-VN")}</dd></div>
          </dl>
          {nameIssue && <p id="profile-name-issue" role="alert" className="text-sm text-alert">{nameIssue}</p>}
          {update.isError && <p role="alert" className="text-sm text-alert">{apiError(update.error)}</p>}
          <Button type="submit" disabled={update.isPending || nameDraft === null || nameDraft.trim() === name}>{update.isPending ? "Đang cập nhật…" : "Cập nhật hồ sơ"}</Button>
        </form>
      )}
      {session && <><AvatarSettings owner={session.user.id} /><EmailSettings owner={session.user.id} email={session.user.email} /></>}
      <form className="panel space-y-4 p-5" onSubmit={(event) => void changePassword(event)}>
        <h2 className="flex items-center gap-2 text-lg font-bold"><LockKeyhole className="size-5 text-forest" />Đổi mật khẩu</h2>
        <PasswordField name="current" label="Mật khẩu hiện tại" autoComplete="current-password" minLength={1} />
        <PasswordField label="Mật khẩu mới" describedBy="profile-password-hint" />
        <p id="profile-password-hint" className="text-xs text-secondary">{passwordHint}</p>
        <PasswordField label="Xác nhận mật khẩu mới" name="confirmation" />
        {passwordIssue && <p role="alert" className="text-sm text-alert">{passwordIssue}</p>}
        <Button type="submit" variant="secondary" disabled={changing}>{changing ? "Đang cập nhật…" : "Đổi mật khẩu"}</Button>
      </form>
        </div>
      </div>
    </section>
  );
}
