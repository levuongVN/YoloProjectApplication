import { ChevronDown, LogOut, UserRound } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "../../components/ui/Button";
import { useAuth } from "./authContext";
import { signOutAccount } from "./supabase";
import { useProfile } from "./useProfile";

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
  const words = profile.data?.fullName?.trim().split(/\s+/).filter(Boolean) ?? [];
  const initials = words.length ? (words[0][0] + (words.length > 1 ? words[words.length - 1][0] : "")).toLocaleUpperCase("vi-VN") : "";
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <Button type="button" variant="secondary" className="max-w-44 gap-2 px-3" aria-label="Tùy chọn tài khoản">
          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-mist text-xs font-bold text-forest" aria-hidden="true">
            {initials || <UserRound />}
          </span>
          <span className="hidden truncate lg:inline">{name}</span><ChevronDown className="hidden sm:block" />
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={6} className="panel z-50 w-56 max-w-[calc(100vw-2rem)] p-1.5">
          <DropdownMenu.Label className="truncate border-b border-line px-3 py-2 text-sm font-semibold">
            {name}{profile.data?.role === "admin" && <span className="block text-xs text-forest">Quản trị viên</span>}
          </DropdownMenu.Label>
          <DropdownMenu.Item asChild className={menuItem}><Link to="/lich-su">Lịch sử nhận diện</Link></DropdownMenu.Item>
          <DropdownMenu.Item asChild className={menuItem}><Link to="/ho-so">Hồ sơ cá nhân</Link></DropdownMenu.Item>
          <DropdownMenu.Item className={menuItem} onSelect={() => {
            void signOutAccount().then(() => navigate("/", { replace: true }))
              .catch(() => toast.error("Chưa thể đăng xuất. Vui lòng thử lại."));
          }}><LogOut className="mr-2 size-4" aria-hidden="true" />Đăng xuất</DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
