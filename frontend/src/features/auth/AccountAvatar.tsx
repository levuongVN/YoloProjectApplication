import { UserRound } from "lucide-react";
import { cn } from "../../lib/utils";

export function AccountAvatar({ name, className }: { name?: string | null; className?: string }) {
  const words = name?.trim().split(/\s+/).filter(Boolean) ?? [];
  const initials = words.length ? (words[0][0] + (words.length > 1 ? words[words.length - 1][0] : "")).toLocaleUpperCase("vi-VN") : "";
  return <span aria-hidden="true" className={cn("grid size-8 shrink-0 place-items-center rounded-full bg-mist font-bold text-forest", className)}>
    {initials || <UserRound className="size-5" />}
  </span>;
}
