import * as React from "react";

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  rounded?: "sm" | "md" | "lg" | "xl" | "full";
}

const ROUNDED_MAP: Record<NonNullable<SkeletonProps["rounded"]>, string> = {
  sm: "rounded",
  md: "rounded-md",
  lg: "rounded-lg",
  xl: "rounded-xl",
  full: "rounded-full",
};

export function Skeleton({
  rounded = "lg",
  className = "",
  ...props
}: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={[
        "animate-pulse motion-reduce:animate-none bg-[#4A3728]/12",
        ROUNDED_MAP[rounded],
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    />
  );
}

export function CardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="rounded-xl border border-[#4A3728]/12 bg-[#FAF6F0] p-4 space-y-3"
    >
      <Skeleton className="aspect-[4/3] w-full" />
      <Skeleton className="h-5 w-2/3" rounded="md" />
      <Skeleton className="h-4 w-full" rounded="md" />
      <Skeleton className="h-4 w-4/5" rounded="md" />
    </div>
  );
}
