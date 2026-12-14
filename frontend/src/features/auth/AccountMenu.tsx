import { ChevronDown, History, LogOut, Shield, UserRound } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "../../components/ui/Button";
import { useAuth } from "./authContext";
import { signOutAccount } from "./supabase";
import { useProfile } from "./useProfile";
import { AccountAvatar } from "./AccountAvatar";

const menuItem = "flex min-h-11 cursor-pointer items-center rounded-lg px-3 text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-forest data-[highlighted]:bg-mist";

export function AccountMenu() {
  const { session, loading } = useAuth();
  const profile = useProfile();
  const navigate = useNavigate();
  if (loading) return <span className="sr-only" role="status">Đang tải tài khoản</span>;
  if (!session) return (
    <div className="hidden items-center gap-2 md:flex">
      <Button asChild variant="ghost"><Link to="/dang-ky">Đăng ký</Link></Button>
      <Button asChild><Link to="/dang-nhap">Đăng nhập</Link></Button>
    </div>
  );

  const name = profile.data?.fullName || "Tài khoản";
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <Button type="button" variant="secondary" className="max-w-44 gap-2 px-3" aria-label="Tùy chọn tài khoản">
          <AccountAvatar name={profile.data?.fullName} owner={session.user.id} className="size-7 text-xs" />
          <span className="hidden truncate lg:inline">{name}</span><ChevronDown className="hidden sm:block" />
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={9} collisionPadding={12} className="panel preview-enter z-50 w-72 max-w-[calc(100vw-1.5rem)] p-1.5 shadow-lg">
          <DropdownMenu.Label className="flex items-start gap-3 px-3 py-3">
            <AccountAvatar name={profile.data?.fullName} owner={session.user.id} className="size-10 text-sm" />
            <span className="min-w-0">
              <span className="block wrap-anywhere text-sm font-bold">{profile.isPending ? "Đang tải hồ sơ…" : name}</span>
              <span className="mt-0.5 block wrap-anywhere text-xs text-secondary">{session.user.email}</span>
              {profile.data?.role === "admin" && <span className="mt-1 inline-block rounded-full bg-mist px-2 py-0.5 text-xs font-semibold text-forest">Quản trị viên</span>}
            </span>
          </DropdownMenu.Label>
          <DropdownMenu.Separator className="my-1 h-px bg-line" />
          <DropdownMenu.Item asChild className={menuItem}><Link to="/ho-so"><UserRound className="mr-2 size-4" />Hồ sơ cá nhân</Link></DropdownMenu.Item>
          {profile.data?.role === "admin" && !profile.isError && <DropdownMenu.Item asChild className={menuItem}>
            <Link to="/admin"><Shield className="mr-2 size-4" />Quản trị hệ thống</Link>
          </DropdownMenu.Item>}
          <DropdownMenu.Item asChild className={menuItem}><Link to="/lich-su"><History className="mr-2 size-4" />Lịch sử nhận diện</Link></DropdownMenu.Item>
          <DropdownMenu.Separator className="my-1 h-px bg-line" />
          <DropdownMenu.Item className={`${menuItem} text-alert`} onSelect={() => {
            void signOutAccount().then(() => navigate("/", { replace: true }))
              .catch(() => toast.error("Chưa thể đăng xuất. Vui lòng thử lại."));
          }}><LogOut className="mr-2 size-4" aria-hidden="true" />Đăng xuất</DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
