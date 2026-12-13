import * as React from "react";

export interface PageHeaderProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export function PageHeader({
  title,
  description,
  action,
  className = "",
}: PageHeaderProps) {
  return (
    <section
      className={`border-b border-[#E6DDD0] bg-[#FAF6F0]/70 ${className}`.trim()}
    >
      <div className="mx-auto flex max-w-7xl flex-col gap-5 px-4 py-10 sm:px-6 md:flex-row md:items-end md:justify-between lg:px-8 lg:py-14">
        <div className="max-w-3xl space-y-3">
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-[#4A3728] sm:text-4xl lg:text-5xl">
            {title}
          </h1>
          {description && (
            <p className="text-base leading-relaxed text-[#5C534B] sm:text-lg">
              {description}
            </p>
          )}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
    </section>
  );
}
