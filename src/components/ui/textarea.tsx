"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: boolean;
}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, error, ...props }, ref) => {
    return (
      <textarea
        className={cn(
          "flex min-h-[90px] w-full rounded-md border border-[#E5E3DC] bg-white px-3 py-2 text-sm text-[#1A1915] placeholder:text-[#A8A49E] transition-colors focus-visible:outline-none focus-visible:border-[#1B3A6B] focus-visible:ring-1 focus-visible:ring-[#1B3A6B] disabled:cursor-not-allowed disabled:opacity-50",
          error && "border-[#7A1A1A] focus-visible:border-[#7A1A1A] focus-visible:ring-[#7A1A1A]",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Textarea.displayName = "Textarea";

export { Textarea };

