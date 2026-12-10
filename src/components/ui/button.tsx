"use client";

import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-semibold transition-all duration-200 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 active:translate-y-px",
  {
    variants: {
      variant: {
        primary:
          "brand-gradient text-white shadow-md shadow-brand-600/25 hover:shadow-lg hover:shadow-brand-600/30 hover:brightness-105",
        secondary:
          "bg-surface border border-line text-fg shadow-xs hover:bg-surface-muted hover:border-line-strong",
        ghost: "text-fg-muted hover:bg-surface-muted hover:text-fg",
        outline:
          "border border-brand-300 bg-brand-50/60 text-brand-700 hover:bg-brand-50 hover:border-brand-400 dark:border-brand-800 dark:bg-brand-950/50 dark:text-brand-200 dark:hover:bg-brand-950",
        danger:
          "bg-danger text-white shadow-md shadow-danger/20 hover:brightness-105",
        success: "bg-success text-white shadow-md shadow-success/20 hover:brightness-105",
        link: "text-brand-600 underline-offset-4 hover:underline dark:text-brand-300",
      },
      size: {
        // Alvos de toque de 44px no celular (ponteiro grosso); no desktop
        // com mouse o tamanho visual permanece o mesmo.
        sm: "h-9 px-3 text-[13px] rounded-md [@media(pointer:coarse)]:h-11",
        md: "h-10 px-4",
        lg: "h-12 px-6 text-[15px] rounded-xl",
        icon: "size-10 p-0 [@media(pointer:coarse)]:size-11",
        "icon-sm": "size-9 p-0 rounded-md [@media(pointer:coarse)]:size-11",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, loading, children, disabled, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        ref={ref}
        className={cn(buttonVariants({ variant, size }), className)}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        {...props}
      >
        {loading ? (
          <>
            <Loader2 className="animate-spin" aria-hidden />
            {children}
          </>
        ) : (
          children
        )}
      </Comp>
    );
  },
);
Button.displayName = "Button";

export { buttonVariants };
