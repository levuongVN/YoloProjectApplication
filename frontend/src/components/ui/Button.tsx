import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import { cn } from "../../lib/utils";

const buttonVariants = cva(
  "focus-ring inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold transition duration-200 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        primary: "bg-forest text-white shadow-[0_8px_24px_rgba(23,77,54,.18)] hover:-translate-y-0.5 hover:bg-[#103e2b]",
        secondary: "border border-forest/18 bg-white text-forest hover:-translate-y-0.5 hover:border-forest/35 hover:bg-mist",
        ghost: "text-ink hover:bg-forest/7 hover:text-forest",
        danger: "bg-alert text-white hover:bg-[#a9412d]",
      },
      size: { default: "h-11", lg: "h-13 px-7 text-base", icon: "size-11 p-0" },
    },
    defaultVariants: { variant: "primary", size: "default" },
  },
);

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof buttonVariants> & {
  asChild?: boolean;
};

// Adapted from the shadcn/ui Radix Button component.
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Component = asChild ? Slot.Root : "button";
    return <Component data-slot="button" ref={ref} className={cn(buttonVariants({ variant, size }), className)} {...props} />;
  },
);
Button.displayName = "Button";

