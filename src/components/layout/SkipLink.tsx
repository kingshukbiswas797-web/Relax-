import * as React from "react";

export function SkipLink({ targetId = "main-content" }: { targetId?: string }) {
  return (
    <a
      href={`#${targetId}`}
      className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:inline-flex focus:min-h-[44px] focus:items-center focus:rounded-md focus:bg-[#4A3728] focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-[#FAF6F0] focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-[#A44A3F]"
    >
      Skip to main content
    </a>
  );
}
