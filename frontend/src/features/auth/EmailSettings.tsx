import { Mail } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Button } from "../../components/ui/Button";
import { PasswordField } from "./AuthPages";
import { useAuth } from "./authContext";
import { authClient } from "./supabase";

export function EmailSettings({ owner, email }: { owner: string; email?: string }) {
  const { isCurrentAccount } = useAuth();
  const [pending, setPending] = useState("");
  const [issue, setIssue] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    void authClient().then((client) => client.auth.getUser()).then(({ data }) => {
      if (active && data.user?.id === owner) setPending(data.user.new_email ?? "");
    }).catch(() => {});
    return () => { active = false; };
  }, [owner, email]);

  async function request(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !email) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const next = String(values.get("email") ?? "").trim();
    if (next.toLowerCase() === email.toLowerCase()) { setIssue("Hãy nhập địa chỉ email khác địa chỉ hiện tại."); return; }
    setBusy(true);
    setIssue("");
    try {
      const client = await authClient();
      const session = await client.auth.getSession();
      if (session.data.session?.user.id !== owner) throw new Error("Session changed");
      const verified = await client.auth.signInWithPassword({ email, password: String(values.get("emailProof") ?? "") });
      if (verified.error || verified.data.user?.id !== owner) {
        setIssue("Không xác thực được. Hãy kiểm tra mật khẩu hoặc đăng nhập lại.");
        return;
      }
      if (!isCurrentAccount(owner)) return;
      const current = await client.auth.getSession();
      if (current.data.session?.user.id !== owner) return;
      const result = await client.auth.updateUser({ email: next }, {
        emailRedirectTo: new URL("/xac-nhan-email", window.location.origin).toString(),
      });
      if (result.error) {
        setIssue(result.error.code === "email_exists" || result.error.code === "user_already_exists"
          ? "Địa chỉ email này đã được sử dụng." : "Chưa gửi được liên kết xác minh. Hãy đợi rồi thử lại.");
        return;
      }
      if (!isCurrentAccount(owner)) return;
      setPending(result.data.user?.email === next ? "" : result.data.user?.new_email ?? next);
      form.reset();
    } catch {
      setIssue("Không thể đổi email lúc này. Vui lòng thử lại.");
    } finally {
      setBusy(false);
    }
  }

  return <form className="panel space-y-4 p-5" onSubmit={(event) => void request(event)}>
    <h2 className="flex items-center gap-2 text-lg font-bold"><Mail className="size-5 text-forest" />Email và bảo mật</h2>
    <p className="text-sm text-secondary">Email hiện tại · {email}</p>
    {pending && <p role="status" className="rounded-lg bg-mist p-3 text-sm text-forest">
      Chờ xác minh {pending}. Mở các liên kết được gửi đến địa chỉ cũ và mới theo thiết lập bảo mật.
    </p>}
    <label className="block text-sm font-semibold">Email mới
      <input type="email" name="email" required maxLength={254} autoComplete="email" defaultValue={pending}
        className="mt-2 block h-11 w-full rounded-xl border border-line px-3" />
    </label>
    <PasswordField label="Mật khẩu xác thực email" name="emailProof" autoComplete="current-password" minLength={1} />
    {issue && <p role="alert" className="text-sm text-alert">{issue}</p>}
    <div className="flex flex-wrap gap-2">
      <Button type="submit" variant="secondary" disabled={busy || !email}>{busy ? "Đang xác thực…" : "Gửi yêu cầu đổi email"}</Button>
      <Button asChild variant="ghost"><Link to="/xac-nhan-email">Hướng dẫn xác minh</Link></Button>
    </div>
  </form>;
}
