import { Eye, EyeOff } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "../../components/ui/Button";
import { useAuth } from "./authContext";
import { authClient, authConfigured } from "./supabase";

const field = "min-h-11 w-full rounded-xl border border-line bg-white px-3 text-sm";
const modes = {
  login: "Đăng nhập",
  register: "Đăng ký",
  forgot: "Quên mật khẩu",
  reset: "Đặt lại mật khẩu",
  confirm: "Xác nhận email",
};

export function PasswordField({ label = "Mật khẩu", name = "password", autoComplete = "new-password", minLength = 8 }: {
  label?: string; name?: string; autoComplete?: string; minLength?: number;
}) {
  const [shown, setShown] = useState(false);
  const id = `auth-${name}`;
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-sm font-semibold">{label}</label>
      <div className="relative">
        <input id={id} name={name} required type={shown ? "text" : "password"} autoComplete={autoComplete}
          minLength={minLength} maxLength={128} className={`${field} pr-12`} />
        <Button type="button" variant="ghost" size="icon" className="absolute inset-y-0 right-0"
          aria-label={`${shown ? "Ẩn" : "Hiện"} ${label.toLowerCase()}`} aria-pressed={shown}
          onClick={() => setShown((value) => !value)}>{shown ? <EyeOff /> : <Eye />}</Button>
      </div>
    </div>
  );
}

function authMessage(error: unknown) {
  const code = typeof error === "object" && error !== null && "code" in error ? error.code : null;
  if (code === "invalid_credentials") return "Email hoặc mật khẩu chưa đúng.";
  if (code === "email_not_confirmed") return "Hãy xác nhận email trước khi đăng nhập.";
  if (code === "weak_password") return "Mật khẩu chưa đạt yêu cầu bảo mật.";
  if (code === "same_password") return "Hãy chọn mật khẩu khác mật khẩu hiện tại.";
  if (code === "over_email_send_rate_limit" || code === "over_request_rate_limit") return "Bạn đã gửi nhiều yêu cầu. Vui lòng thử lại sau.";
  return "Chưa thể hoàn tất yêu cầu tài khoản. Vui lòng thử lại.";
}

export function ProtectedRoute() {
  const { session, loading, failed } = useAuth();
  const location = useLocation();
  if (loading) return <p role="status" className="shell py-10 text-secondary">Đang kiểm tra phiên đăng nhập…</p>;
  if (failed) return <p role="alert" className="shell py-10 text-alert">Chưa thể kết nối hệ thống tài khoản.</p>;
  if (!session) return <Navigate to="/dang-nhap" state={{ from: location.pathname }} replace />;
  return <Outlet />;
}

export function AuthPage({ mode }: { mode: keyof typeof modes }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { loading } = useAuth();
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [verified, setVerified] = useState(false);
  const callback = useRef<Promise<void> | null>(null);
  const callbackMode = mode === "confirm" || mode === "reset";
  const safeReturn = typeof location.state?.from === "string" &&
    /^(\/ket-qua|\/ho-so|\/lich-su(?:\/[0-9a-f-]+)?)$/i.test(location.state.from) ? location.state.from : "/ho-so";

  useEffect(() => {
    if (!authConfigured || !callbackMode) return;
    let active = true;
    const code = new URLSearchParams(location.search).get("code");
    if (!code && !callback.current) return;
    callback.current ??= (async () => {
      const client = await authClient();
      const { data, error: issue } = await client.auth.exchangeCodeForSession(code!);
      if (issue || !data.session) throw issue ?? new Error("Missing session");
    })();
    void callback.current.then(() => {
      if (active) {
        setVerified(true);
        if (location.search) navigate(location.pathname, { replace: true });
      }
    }).catch(() => {
      if (active) {
        setError("Liên kết đã hết hạn hoặc cần mở trong trình duyệt đã gửi yêu cầu.");
        if (location.search) navigate(location.pathname, { replace: true });
      }
    });
    return () => { active = false; };
  }, [callbackMode, location.pathname, location.search, navigate]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setError("");
    setNotice("");
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email") ?? "").trim();
    const password = String(data.get("password") ?? "");
    const fullName = String(data.get("fullName") ?? "").trim();
    if (mode === "register" && !fullName) { setError("Vui lòng nhập họ và tên."); return; }
    if ((mode === "register" || mode === "reset") && password !== data.get("confirmation")) {
      setError("Mật khẩu xác nhận chưa khớp."); return;
    }
    setPending(true);
    try {
      const client = await authClient();
      if (mode === "login") {
        const { error: issue } = await client.auth.signInWithPassword({ email, password });
        if (issue) throw issue;
        navigate(safeReturn, { replace: true });
      } else if (mode === "register") {
        const { data: result, error: issue } = await client.auth.signUp({ email, password, options: {
          data: { full_name: fullName }, emailRedirectTo: new URL("/xac-nhan-email", locationOrigin()).href,
        } });
        if (issue) throw issue;
        if (result.session) navigate(safeReturn, { replace: true });
        else setNotice("Nếu địa chỉ hợp lệ, hãy kiểm tra email để xác nhận tài khoản.");
      } else if (mode === "forgot") {
        const { error: issue } = await client.auth.resetPasswordForEmail(email, {
          redirectTo: new URL("/dat-lai-mat-khau", locationOrigin()).href,
        });
        if (issue) throw issue;
        setNotice("Nếu địa chỉ đã đăng ký, hãy kiểm tra email để đặt lại mật khẩu.");
      } else if (mode === "reset" && verified) {
        const { error: issue } = await client.auth.updateUser({ password });
        if (issue) throw issue;
        toast.success("Đã cập nhật mật khẩu.");
        navigate("/ho-so", { replace: true });
      }
    } catch (issue) {
      setError(authMessage(issue));
    } finally {
      setPending(false);
    }
  }

  const showForm = authConfigured && (!callbackMode || mode === "reset" && verified);
  return (
    <section className="workbench max-w-xl py-8 sm:py-12">
      <div className="panel space-y-5 p-5 sm:p-7">
        <h1 className="page-title">{modes[mode]}</h1>
        {!authConfigured && <p className="text-sm text-secondary">Môi trường này chưa cấu hình tài khoản Supabase.</p>}
        {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-alert">{error}</p>}
        {notice && <p role="status" className="rounded-xl bg-mist p-3 text-sm text-forest">{notice}</p>}
        {authConfigured && callbackMode && !verified && !error && (
          <p role="status" className="text-sm text-secondary">{location.search ? "Đang kiểm tra liên kết…" : "Hãy mở liên kết trong email trên trình duyệt đã gửi yêu cầu."}</p>
        )}
        {mode === "confirm" && verified && <><p role="status">Email đã được xác nhận.</p><Button asChild><Link to="/ho-so">Mở hồ sơ</Link></Button></>}
        {showForm && (
          <form onSubmit={(event) => void submit(event)} className="space-y-4">
            {mode === "register" && <label className="block space-y-1.5 text-sm font-semibold">Họ và tên
              <input className={field} name="fullName" required maxLength={150} autoComplete="name" />
            </label>}
            {mode !== "reset" && <label className="block space-y-1.5 text-sm font-semibold">Email
              <input className={field} name="email" type="email" required maxLength={254} autoComplete="email" />
            </label>}
            {mode !== "forgot" && <PasswordField autoComplete={mode === "login" ? "current-password" : "new-password"} minLength={mode === "login" ? 1 : 8} />}
            {(mode === "register" || mode === "reset") && <PasswordField label="Xác nhận mật khẩu" name="confirmation" />}
            <Button type="submit" className="w-full" disabled={pending || loading}>
              {pending ? "Đang xử lý…" : mode === "forgot" ? "Gửi liên kết đặt lại" : modes[mode]}
            </Button>
          </form>
        )}
        <nav aria-label="Tùy chọn tài khoản" className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-forest">
          {mode !== "login" && <Link to="/dang-nhap" state={{ from: safeReturn }} className="underline">Đăng nhập</Link>}
          {mode !== "register" && <Link to="/dang-ky" state={{ from: safeReturn }} className="underline">Đăng ký</Link>}
          {mode === "login" && <Link to="/quen-mat-khau" className="underline">Quên mật khẩu?</Link>}
        </nav>
      </div>
    </section>
  );
}

function locationOrigin() { return window.location.origin; }
