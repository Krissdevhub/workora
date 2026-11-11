"use client";

import * as React from "react";
import * as ProgressPrimitive from "@radix-ui/react-progress";
import { cn } from "@/lib/utils";

const Progress = React.forwardRef<
  React.ElementRef<typeof ProgressPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof ProgressPrimitive.Root> & {
    indicatorClassName?: string;
    showLabel?: boolean;
    label?: string;
  }
>(({ className, value, indicatorClassName, showLabel = false, label, ...props }, ref) => (
  <div className="flex flex-col gap-1.5 w-full">
    {(showLabel || label) && (
      <div className="flex items-center justify-between">
        {label && <span className="text-sm text-[#4A4740]">{label}</span>}
        {showLabel && (
          <span className="text-sm font-medium text-[#1B3A6B]">{Math.round(value ?? 0)}%</span>
        )}
      </div>
    )}
    <ProgressPrimitive.Root
      ref={ref}
      className={cn(
        "relative h-2 w-full overflow-hidden rounded-full bg-[#E5E3DC]",
        className
      )}
      {...props}
    >
      <ProgressPrimitive.Indicator
        className={cn(
          "h-full w-full flex-1 bg-[#1B3A6B] transition-all duration-300 ease-in-out",
          indicatorClassName
        )}
        style={{ transform: `translateX(-${100 - (value || 0)}%)` }}
      />
    </ProgressPrimitive.Root>
  </div>
));
Progress.displayName = ProgressPrimitive.Root.displayName;

export { Progress };
