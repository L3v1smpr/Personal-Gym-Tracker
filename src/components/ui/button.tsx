"use client";

import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg disabled:pointer-events-none disabled:opacity-50 select-none cursor-pointer",
  {
    variants: {
      variant: {
        default: "bg-accent text-accent-fg hover:bg-accent-hover",
        secondary:
          "bg-surface-elevated text-text-primary border border-border hover:bg-surface-hover hover:border-border-strong",
        outline:
          "bg-transparent text-text-primary border border-border-strong hover:bg-surface-elevated",
        ghost: "bg-transparent text-text-secondary hover:text-text-primary hover:bg-surface-elevated",
        danger: "bg-danger-soft text-danger border border-danger/30 hover:bg-danger/20",
        success: "bg-success-soft text-success border border-success/30 hover:bg-success/20",
      },
      size: {
        default: "min-h-11 px-4 py-2",
        sm: "min-h-9 px-3 text-xs rounded-lg",
        lg: "min-h-12 px-6 text-base rounded-xl",
        xl: "min-h-14 px-8 text-lg rounded-2xl",
        icon: "h-11 w-11 p-0",
        iconSm: "h-9 w-9 p-0 rounded-lg",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
