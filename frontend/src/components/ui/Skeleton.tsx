import type { ComponentProps } from "react";
import { cn } from "../../lib/utils";

// Adapted from the shadcn/ui Skeleton component.
export function Skeleton({ className, ...props }: ComponentProps<"div">) {
  return <div data-slot="skeleton" aria-hidden="true" className={cn("animate-pulse rounded-md bg-mist", className)} {...props} />;
}
