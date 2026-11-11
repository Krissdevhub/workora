"use client";

import * as React from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";

interface SortSelectProps {
  currentSort: string;
}

export default function SortSelect({ currentSort }: SortSelectProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const [isPending, startTransition] = React.useTransition();

  const handleSortChange = (newSort: string) => {
    const params = new URLSearchParams(searchParams ? searchParams.toString() : "");

    if (newSort === "newest") {
      params.delete("sort");
    } else {
      params.set("sort", newSort);
    }

    startTransition(() => {
      const queryString = params.toString();
      router.push(`${pathname}${queryString ? `?${queryString}` : ""}`);
    });
  };

  return (
    <div className="relative inline-block">
      <select
        value={currentSort}
        aria-label="Sort projects"
        disabled={isPending}
        onChange={(e) => handleSortChange(e.target.value)}
        className={`bg-white border border-gray-200 text-gray-800 text-xs font-semibold py-1.5 px-2.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 cursor-pointer shadow-2xs transition-all ${
          isPending ? "opacity-60 pointer-events-none" : ""
        }`}
      >
        <option value="newest">Newest First</option>
        <option value="budget-high">Budget: High to Low</option>
        <option value="budget-low">Budget: Low to High</option>
      </select>
    </div>
  );
}

