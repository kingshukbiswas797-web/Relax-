import * as React from "react";

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  className?: string;
}

export function Skeleton({ className = "", ...props }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-md bg-[#E6DDD0]/80 ${className}`.trim()}
      {...props}
    />
  );
}

export function CardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="rounded-lg border border-[#E6DDD0] bg-[#FAF6F0] overflow-hidden"
    >
      <Skeleton className="aspect-[4/3] w-full rounded-none" />
      <div className="p-6 space-y-3">
        <Skeleton className="h-5 w-2/3" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-4/5" />
      </div>
    </div>
  );
}

export function MenuRowSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex flex-col gap-3 rounded-lg border border-[#E6DDD0] bg-[#FAF6F0] p-5"
    >
      <div className="flex items-center justify-between gap-4">
        <Skeleton className="h-5 w-1/2" />
        <Skeleton className="h-5 w-16 rounded-full" />
      </div>
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-3/4" />
    </div>
  );
}
