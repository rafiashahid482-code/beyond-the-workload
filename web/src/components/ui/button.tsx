import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap font-sans text-[0.9375rem] font-medium transition-colors disabled:pointer-events-none disabled:opacity-40",
  {
    variants: {
      variant: {
        primary: "bg-burgundy text-cream hover:bg-burgundy-deep",
        outline: "border border-ink/70 text-ink hover:bg-ink hover:text-paper",
        ghost: "text-ink-soft hover:text-ink hover:bg-paper-deep",
        quiet: "text-burgundy-light underline underline-offset-4 decoration-burgundy/40 hover:decoration-burgundy",
      },
      size: { md: "h-11 px-5 rounded-[2px]", lg: "h-[3.25rem] px-7 rounded-[2px] text-base", sm: "h-9 px-3.5 rounded-[2px] text-sm" },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant, size, asChild, ...props }, ref) => {
  const Comp = asChild ? Slot : "button";
  return <Comp ref={ref} className={cn(buttonVariants({ variant, size }), className)} {...props} />;
});
Button.displayName = "Button";
export { buttonVariants };
