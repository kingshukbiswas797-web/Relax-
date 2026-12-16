import * as React from "react";
import Link from "next/link";
import { AlertCircle, Inbox } from "lucide-react";
import { CardSkeleton } from "@/components/ui/Skeleton";

export interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
  icon?: React.ReactNode;
  className?: string;
}

export function EmptyState({
  title,
  description,
  actionLabel,
  actionHref,
  onAction,
  icon,
  className = "",
}: EmptyStateProps) {
  return (
    <div
      className={[
        "rounded-2xl border border-dashed border-[#4A3728]/25 bg-[#FAF6F0] px-6 py-10 text-center",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#EDE4D7] text-[#4A3728]">
        {icon ?? <Inbox className="h-5 w-5" aria-hidden="true" />}
      </div>
      <h3 className="mt-4 font-serif text-2xl font-semibold text-[#4A3728]">
        {title}
      </h3>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#2A2A2A]/80">
        {description}
      </p>
      {actionLabel && actionHref ? (
        <div className="mt-6">
          <Link
            href={actionHref}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#A44A3F] px-5 py-2.5 text-sm font-medium text-[#F5EFE6] transition-colors hover:bg-[#8E3E34]"
          >
            {actionLabel}
          </Link>
        </div>
      ) : null}
      {actionLabel && !actionHref && onAction ? (
        <div className="mt-6">
          <button
            type="button"
            onClick={onAction}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#A44A3F] px-5 py-2.5 text-sm font-medium text-[#F5EFE6] transition-colors hover:bg-[#8E3E34]"
          >
            {actionLabel}
          </button>
        </div>
      ) : null}
    </div>
  );
}

export interface ErrorStateProps {
  title?: string;
  description: string;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}

export function ErrorState({
  title = "Unable to load this section",
  description,
  onRetry,
  retryLabel = "Try again",
  className = "",
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={[
        "rounded-2xl border border-[#A44A3F]/35 bg-[#FAF6F0] px-6 py-8 text-center",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#A44A3F]/12 text-[#A44A3F]">
        <AlertCircle className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3 className="mt-4 font-serif text-2xl font-semibold text-[#4A3728]">
        {title}
      </h3>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#2A2A2A]/80">
        {description}
      </p>
      {onRetry ? (
        <div className="mt-5">
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#4A3728]/30 bg-transparent px-5 py-2.5 text-sm font-medium text-[#4A3728] transition-colors hover:bg-[#4A3728]/8"
          >
            {retryLabel}
          </button>
        </div>
      ) : null}
    </div>
  );
}

export interface LoadingStateProps {
  count?: number;
  label?: string;
  className?: string;
}

export function LoadingState({
  count = 3,
  label = "Loading content...",
  className = "",
}: LoadingStateProps) {
  return (
    <div aria-busy="true" aria-label={label} className={className}>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: count }, (_, idx) => (
          <CardSkeleton key={idx} />
        ))}
      </div>
    </div>
  );
}
