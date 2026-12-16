import * as React from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

export interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange?: (nextPage: number) => void;
  buildHref?: (targetPage: number) => string;
  className?: string;
}

function getVisiblePages(current: number, total: number): (number | "ellipsis")[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }

  const pages: (number | "ellipsis")[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  if (start > 2) pages.push("ellipsis");
  for (let p = start; p <= end; p++) {
    pages.push(p);
  }
  if (end < total - 1) pages.push("ellipsis");
  pages.push(total);

  return pages;
}

export function Pagination({
  page,
  totalPages,
  onPageChange,
  buildHref,
  className = "",
}: PaginationProps) {
  if (totalPages <= 1) return null;

  const safePage = Math.max(1, Math.min(page, totalPages));
  const items = getVisiblePages(safePage, totalPages);

  const renderControl = (
    targetPage: number,
    label: React.ReactNode,
    ariaLabel: string,
    disabled: boolean,
    isActive = false
  ) => {
    const baseClasses = [
      "inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg px-3 text-sm font-medium transition-colors",
      "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A44A3F]",
      isActive
        ? "bg-[#4A3728] text-[#F5EFE6] border border-[#4A3728]"
        : disabled
        ? "cursor-not-allowed border border-[#4A3728]/15 text-[#2A2A2A]/35"
        : "border border-[#4A3728]/25 bg-[#FAF6F0] text-[#4A3728] hover:bg-[#4A3728]/8",
    ].join(" ");

    if (disabled) {
      return (
        <span aria-disabled="true" className={baseClasses}>
          {label}
        </span>
      );
    }

    if (buildHref) {
      return (
        <Link
          href={buildHref(targetPage)}
          aria-label={ariaLabel}
          aria-current={isActive ? "page" : undefined}
          className={baseClasses}
        >
          {label}
        </Link>
      );
    }

    return (
      <button
        type="button"
        onClick={() => onPageChange?.(targetPage)}
        aria-label={ariaLabel}
        aria-current={isActive ? "page" : undefined}
        className={baseClasses}
      >
        {label}
      </button>
    );
  };

  return (
    <nav
      aria-label="Pagination"
      className={`flex flex-wrap items-center justify-center gap-2 ${className}`.trim()}
    >
      {renderControl(
        safePage - 1,
        <>
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          <span className="ml-1 hidden sm:inline">Previous</span>
        </>,
        "Previous page",
        safePage <= 1
      )}

      {items.map((item, idx) =>
        item === "ellipsis" ? (
          <span
            key={`ellipsis-${idx}`}
            aria-hidden="true"
            className="inline-flex min-h-[44px] items-center px-1.5 text-sm text-[#2A2A2A]/55"
          >
            ...
          </span>
        ) : (
          <React.Fragment key={item}>
            {renderControl(
              item,
              item,
              `Page ${item}`,
              false,
              item === safePage
            )}
          </React.Fragment>
        )
      )}

      {renderControl(
        safePage + 1,
        <>
          <span className="mr-1 hidden sm:inline">Next</span>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </>,
        "Next page",
        safePage >= totalPages
      )}
    </nav>
  );
}
