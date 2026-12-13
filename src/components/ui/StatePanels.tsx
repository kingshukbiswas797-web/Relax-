import * as React from "react";
import { AlertCircle, Info, Inbox } from "lucide-react";

export interface EmptyStateProps {
  title: string;
  description: string;
  action?: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
}

export function EmptyState({
  title,
  description,
  action,
  icon,
  className = "",
}: EmptyStateProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-lg border border-dashed border-[#D5C8B6] bg-[#FAF6F0] px-6 py-12 text-center ${className}`.trim()}
    >
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#E6DDD0] text-[#4A3728]">
        {icon ?? <Inbox className="h-5 w-5" aria-hidden="true" />}
      </div>
      <h3 className="font-serif text-xl font-semibold text-[#4A3728]">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-[#5C534B]">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export interface ErrorStateProps {
  title?: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}

export function ErrorState({
  title = "Unable to load content",
  description,
  action,
  className = "",
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={`flex flex-col items-start gap-3 rounded-lg border border-[#A44A3F]/40 bg-[#F8EAE8] p-5 text-[#2A2A2A] ${className}`.trim()}
    >
      <div className="flex items-center gap-2.5 text-[#8B3D33]">
        <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
        <h3 className="font-serif text-lg font-semibold text-[#8B3D33]">{title}</h3>
      </div>
      <p className="text-sm leading-relaxed text-[#4A3728]">{description}</p>
      {action && <div className="pt-1">{action}</div>}
    </div>
  );
}

export interface UnconfiguredNoticeProps {
  label: string;
  detail?: string;
  className?: string;
}

export function UnconfiguredNotice({
  label,
  detail,
  className = "",
}: UnconfiguredNoticeProps) {
  return (
    <div
      className={`flex items-start gap-2.5 rounded-md border border-[#D5C8B6] bg-[#EFE8DD]/70 px-4 py-3 text-sm text-[#4A3728] ${className}`.trim()}
    >
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#4B5941]" aria-hidden="true" />
      <div>
        <p className="font-medium">{label}</p>
        {detail && <p className="mt-0.5 text-xs text-[#5C534B]">{detail}</p>}
      </div>
    </div>
  );
}

export interface FormErrorSummaryProps {
  errors: Array<{ field?: string; message: string }>;
  title?: string;
  summaryRef?: React.Ref<HTMLDivElement>;
}

export function FormErrorSummary({
  errors,
  title = "Please review the highlighted fields before submitting",
  summaryRef,
}: FormErrorSummaryProps) {
  if (errors.length === 0) return null;

  return (
    <div
      ref={summaryRef}
      tabIndex={-1}
      role="alert"
      aria-live="assertive"
      className="rounded-lg border border-[#A44A3F] bg-[#F8EAE8] p-4 text-sm text-[#2A2A2A] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A44A3F]"
    >
      <div className="flex items-center gap-2 font-semibold text-[#8B3D33]">
        <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{title}</span>
      </div>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-[#4A3728]">
        {errors.map((err, idx) => (
          <li key={`${err.field ?? "err"}-${idx}`}>
            {err.field ? (
              <a
                href={`#${err.field}`}
                className="underline underline-offset-2 hover:text-[#8B3D33]"
              >
                {err.message}
              </a>
            ) : (
              err.message
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
