import * as React from "react";

export interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export function PageHeader({
  eyebrow,
  title,
  description,
  action,
}: PageHeaderProps) {
  return (
    <section className="border-b border-[#4A3728]/15 bg-[#EDE4D7]/55">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-3xl space-y-2.5">
            {eyebrow ? (
              <p className="text-xs font-semibold tracking-wider text-[#A44A3F]">
                {eyebrow}
              </p>
            ) : null}
            <h1 className="font-serif text-4xl font-semibold tracking-tight text-[#4A3728] sm:text-5xl">
              {title}
            </h1>
            {description ? (
              <p className="text-base leading-relaxed text-[#2A2A2A]/85 sm:text-lg">
                {description}
              </p>
            ) : null}
          </div>
          {action ? <div className="shrink-0">{action}</div> : null}
        </div>
      </div>
    </section>
  );
}
