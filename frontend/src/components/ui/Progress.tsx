import { Progress as ProgressPrimitive } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "../../lib/utils";

// Adapted from the shadcn/ui Radix Progress component.
const tones = {
  primary: "bg-leaf",
  warning: "bg-amber-600",
  neutral: "bg-slate-500",
};

export function Progress({ className, value = 0, tone = "primary", ...props }: ComponentProps<typeof ProgressPrimitive.Root> & { tone?: keyof typeof tones }) {
  return (
    <ProgressPrimitive.Root
      data-slot="progress" data-tone={tone} value={value}
      className={cn("relative h-3 w-full overflow-hidden rounded-full", tone === "warning" ? "bg-amber-200/70" : "bg-slate-100", className)}
      {...props}
    >
      <ProgressPrimitive.Indicator
        data-slot="progress-indicator"
        className={cn("confidence-indicator h-full w-full rounded-full", tones[tone])}
        style={{ transform: `translateX(${(value ?? 0) - 100}%)` }}
      />
    </ProgressPrimitive.Root>
  );
}
