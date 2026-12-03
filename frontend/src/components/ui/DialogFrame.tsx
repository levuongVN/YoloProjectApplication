import type { ComponentProps, ReactNode } from "react";
import { X } from "lucide-react";
import { Dialog } from "radix-ui";
import { cn } from "../../lib/utils";
import { Button } from "./Button";

export function DialogFrame({ title, description, children, wide, onCloseAutoFocus }: {
  title: string;
  description: string;
  children: ReactNode;
  wide?: boolean;
  onCloseAutoFocus?: ComponentProps<typeof Dialog.Content>["onCloseAutoFocus"];
}) {
  return (
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-50 bg-slate-950/55" />
      <Dialog.Content onCloseAutoFocus={onCloseAutoFocus}
        className={cn("dialog-panel fixed top-1/2 left-1/2 z-[51] max-h-[90dvh] w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-line bg-white shadow-xl", wide && "max-w-5xl")}>
        <header className="sticky top-0 z-20 border-b border-line bg-white px-5 py-4 pr-17">
          <Dialog.Title className="text-lg font-bold">{title}</Dialog.Title>
          <Dialog.Description className="mt-1 text-sm text-muted">{description}</Dialog.Description>
          <Dialog.Close asChild><Button type="button" variant="ghost" size="icon" className="absolute top-2 right-2" aria-label="Đóng cửa sổ"><X aria-hidden="true" /></Button></Dialog.Close>
        </header>
        {children}
      </Dialog.Content>
    </Dialog.Portal>
  );
}
