import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string;
  showTagline?: boolean;
  size?: "sm" | "md" | "lg";
  href?: string;
  light?: boolean;
}

export function Logo({
  className,
  showTagline = true,
  size = "md",
  href = "/",
  light = false,
}: LogoProps) {
  const iconHeights = {
    sm: 24,
    md: 28,
    lg: 36,
  };

  const titleSizes = {
    sm: "text-base",
    md: "text-lg",
    lg: "text-xl",
  };

  const content = (
    <div className={cn("inline-flex items-center gap-2.5 group shrink-0", className)}>
      <div className="relative shrink-0 flex items-center justify-center">
        <Image
          src="/images/logo-icon.png"
          alt="Workora Logo"
          width={iconHeights[size] * 1.5}
          height={iconHeights[size]}
          className="object-contain w-auto transition-transform duration-200 group-hover:scale-105"
          style={{ height: iconHeights[size] }}
          priority
        />
      </div>
      <div className="flex flex-col leading-none">
        <span
          className={cn(
            "font-bold tracking-tight",
            titleSizes[size],
            light ? "text-white" : "text-[#0D1B3E]"
          )}
        >
          Workora
        </span>
        {showTagline && (
          <span
            className={cn(
              "text-[10px] font-medium tracking-wide mt-0.5",
              light ? "text-gray-400" : "text-gray-500"
            )}
          >
            Work. Prove. Grow.
          </span>
        )}
      </div>
    </div>
  );

  if (href) {
    return <Link href={href}>{content}</Link>;
  }

  return content;
}

