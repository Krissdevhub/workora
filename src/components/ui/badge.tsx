import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full font-medium transition-colors",
  {
    variants: {
      variant: {
        default: "badge",
        blue: "badge-blue",
        green: "badge-green",
        amber: "badge-amber",
        red: "bg-[#FEF0F0] text-[#7A1A1A] border border-[#F5A8A8]",
        neutral: "badge-neutral",
        error: "bg-[#FEF0F0] text-[#7A1A1A] border border-[#F5A8A8]",
        outline: "border border-[#E5E3DC] text-[#4A4740] bg-transparent",
        accent: "bg-[#1B3A6B] text-white",
      },
      size: {
        sm: "px-2 py-0.5 text-[11px]",
        md: "px-2.5 py-0.5 text-xs",
        lg: "px-3 py-1 text-sm",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "md",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, size, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant, size }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
