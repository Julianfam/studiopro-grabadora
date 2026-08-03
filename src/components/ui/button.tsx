import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[var(--radius-md)] text-sm font-medium transition-[opacity,transform,background-color,color,border-color,box-shadow] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/45 disabled:pointer-events-none disabled:opacity-40 active:scale-[0.98] no-select",
  {
    variants: {
      variant: {
        default:
          "bg-accent text-accent-fg hover:opacity-95 shadow-[0_8px_24px_color-mix(in_oklab,var(--color-accent)_22%,transparent)]",
        secondary:
          "bg-surface-2 text-fg border border-border hover:bg-surface-3 hover:border-border-strong",
        ghost: "bg-transparent text-muted hover:text-fg hover:bg-surface-2",
        outline:
          "border border-border-strong bg-transparent text-fg hover:bg-surface-2",
        rec: "bg-rec text-fg hover:opacity-90 shadow-[0_0_0_1px_color-mix(in_oklab,var(--color-rec)_40%,transparent),0_8px_28px_color-mix(in_oklab,var(--color-rec)_28%,transparent)]",
        danger: "bg-rec-soft text-rec border border-rec/30 hover:bg-rec/20",
      },
      size: {
        default: "h-11 px-4",
        sm: "h-9 px-3 text-xs rounded-[var(--radius-sm)]",
        lg: "h-12 px-5 text-base",
        icon: "h-11 w-11",
        "icon-sm": "h-9 w-9",
        "icon-lg": "h-14 w-14 rounded-full",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";
