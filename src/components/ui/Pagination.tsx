"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  className?: string;
}

function getVisiblePages(current: number, total: number): Array<number | "ellipsis"> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }

  const pages: Array<number | "ellipsis"> = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  if (start > 2) pages.push("ellipsis");
  for (let i = start; i <= end; i++) {
    pages.push(i);
  }
  if (end < total - 1) pages.push("ellipsis");
  pages.push(total);

  return pages;
}

export function Pagination({
  currentPage,
  totalPages,
  onPageChange,
  className = "",
}: PaginationProps) {
  if (totalPages <= 1) return null;

  const visible = getVisiblePages(currentPage, totalPages);

  return (
    <nav
      aria-label="Pagination"
      className={`flex flex-wrap items-center justify-center gap-2 ${className}`.trim()}
    >
      <button
        type="button"
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage <= 1}
        aria-label="Previous page"
        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-md border border-[#D5C8B6] bg-[#FAF6F0] px-3 text-sm font-medium text-[#4A3728] transition-colors hover:border-[#4A3728] disabled:pointer-events-none disabled:opacity-45 cursor-pointer"
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        <span className="hidden sm:inline">Previous</span>
      </button>

      <ul className="flex items-center gap-1.5">
        {visible.map((entry, idx) =>
          entry === "ellipsis" ? (
            <li
              key={`ellipsis-${idx}`}
              aria-hidden="true"
              className="px-2 text-sm text-[#5C534B]"
            >
              ...
            </li>
          ) : (
            <li key={entry}>
              <button
                type="button"
                onClick={() => onPageChange(entry)}
                aria-current={entry === currentPage ? "page" : undefined}
                aria-label={`Page ${entry}`}
                className={[
                  "inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border px-3 text-sm font-medium transition-colors cursor-pointer",
                  entry === currentPage
                    ? "border-[#4A3728] bg-[#4A3728] text-[#FAF6F0]"
                    : "border-[#D5C8B6] bg-[#FAF6F0] text-[#4A3728] hover:border-[#4A3728]",
                ].join(" ")}
              >
                {entry}
              </button>
            </li>
          )
        )}
      </ul>

      <button
        type="button"
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage >= totalPages}
        aria-label="Next page"
        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-md border border-[#D5C8B6] bg-[#FAF6F0] px-3 text-sm font-medium text-[#4A3728] transition-colors hover:border-[#4A3728] disabled:pointer-events-none disabled:opacity-45 cursor-pointer"
      >
        <span className="hidden sm:inline">Next</span>
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </nav>
  );
}
