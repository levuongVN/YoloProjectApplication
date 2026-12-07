import type { ComponentProps, ReactNode } from "react";
import { X } from "lucide-react";
import { Dialog } from "radix-ui";
import { cn } from "../../lib/utils";
import { Button } from "./Button";

export function DialogFrame({ title, description, children, footer, wide, side, onCloseAutoFocus }: {
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
  side?: "left";
  onCloseAutoFocus?: ComponentProps<typeof Dialog.Content>["onCloseAutoFocus"];
}) {
  return (
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-50 bg-slate-950/55" />
      <Dialog.Content onCloseAutoFocus={onCloseAutoFocus}
        className={cn("dialog-panel fixed z-[51] flex flex-col overflow-hidden border border-line bg-white shadow-xl",
          side === "left" ? "inset-y-0 left-0 w-[min(320px,calc(100%-2rem))] rounded-r-2xl" :
            "top-1/2 left-1/2 max-h-[calc(100dvh-2rem)] w-[calc(100%-1.5rem)] max-w-2xl -translate-x-1/2 -translate-y-1/2 rounded-2xl sm:w-[calc(100%-2rem)]",
          wide && "max-w-5xl")}>
        <header className="relative shrink-0 border-b border-line bg-white px-4 py-3 pr-16 sm:px-5 sm:pr-17">
          <Dialog.Title className="text-lg font-bold">{title}</Dialog.Title>
          <Dialog.Description className="mt-1 text-sm text-muted">{description}</Dialog.Description>
          <Dialog.Close asChild><Button type="button" variant="ghost" size="icon" className="absolute top-2 right-2" aria-label="Đóng cửa sổ"><X aria-hidden="true" /></Button></Dialog.Close>
        </header>
        <div className="min-h-0 overflow-y-auto overscroll-contain">{children}</div>
        {footer && <footer className="shrink-0 border-t border-line bg-white p-3 sm:px-6">{footer}</footer>}
      </Dialog.Content>
    </Dialog.Portal>
  );
}
