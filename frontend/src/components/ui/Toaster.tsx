import { CircleCheck, Info } from "lucide-react";
import { Toaster as Sonner } from "sonner";

// Adapted from the shadcn/ui Sonner component for the fixed TomatoCare theme.
export function Toaster() {
  return (
    <Sonner
      theme="light"
      position="bottom-right"
      containerAriaLabel="Thông báo"
      className="toaster group"
      icons={{ success: <CircleCheck className="size-4 text-forest" />, info: <Info className="size-4" /> }}
      toastOptions={{ classNames: { toast: "border-forest/15 bg-paper text-forest" } }}
    />
  );
}
