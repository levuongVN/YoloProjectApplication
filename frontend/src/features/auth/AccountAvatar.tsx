import { UserRound } from "lucide-react";
import { useEffect, useRef } from "react";
import { cn } from "../../lib/utils";
import { useAccountAvatar } from "./avatarService";

export function AccountAvatar({ name, className, owner }: { name?: string | null; className?: string; owner?: string }) {
  const avatar = useAccountAvatar(owner);
  const words = name?.trim().split(/\s+/).filter(Boolean) ?? [];
  const initials = words.length ? (words[0][0] + (words.length > 1 ? words[words.length - 1][0] : "")).toLocaleUpperCase("vi-VN") : "";
  return <span aria-hidden="true" className={cn("grid size-8 shrink-0 place-items-center overflow-hidden rounded-full bg-mist font-bold text-forest", className)}>
    {avatar.data ? <AvatarImage blob={avatar.data} /> : initials || <UserRound className="size-5" />}
  </span>;
}

function AvatarImage({ blob }: { blob: Blob }) {
  const image = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const element = image.current;
    if (!element) return;
    const url = URL.createObjectURL(blob);
    element.src = url;
    return () => { element.removeAttribute("src"); URL.revokeObjectURL(url); };
  }, [blob]);
  return <img ref={image} alt="" className="size-full object-cover" />;
}
