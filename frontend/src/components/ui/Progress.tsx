import { Progress as ProgressPrimitive } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "../../lib/utils";

// Adapted from the shadcn/ui Radix Progress component.
export function Progress({ className, value = 0, ...props }: ComponentProps<typeof ProgressPrimitive.Root>) {
  return (
    <ProgressPrimitive.Root
      data-slot="progress" value={value}
      className={cn("relative h-3 w-full overflow-hidden rounded-full bg-forest/8", className)}
      {...props}
    >
      <ProgressPrimitive.Indicator
        data-slot="progress-indicator"
        className="confidence-indicator h-full w-full rounded-full bg-leaf"
        style={{ transform: `translateX(${(value ?? 0) - 100}%)` }}
      />
    </ProgressPrimitive.Root>
  );
}
