import * as React from "react";

export type BadgeVariant =
  | "mocha"
  | "rust"
  | "sage"
  | "oat"
  | "outline"
  | "veg"
  | "nonveg"
  | "egg"
  | "vegan";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  mocha: "bg-[#4A3728] text-[#F5EFE6] border border-[#4A3728]",
  rust: "bg-[#A44A3F] text-[#F5EFE6] border border-[#A44A3F]",
  sage: "bg-[#7B8B6F]/18 text-[#2A2A2A] border border-[#7B8B6F]/55",
  oat: "bg-[#EDE4D7] text-[#4A3728] border border-[#4A3728]/20",
  outline: "bg-transparent text-[#4A3728] border border-[#4A3728]/35",
  veg: "bg-[#7B8B6F]/18 text-[#2A2A2A] border border-[#7B8B6F]/60",
  nonveg: "bg-[#A44A3F]/14 text-[#4A3728] border border-[#A44A3F]/45",
  egg: "bg-[#4A3728]/12 text-[#2A2A2A] border border-[#4A3728]/35",
  vegan: "bg-[#7B8B6F]/22 text-[#2A2A2A] border border-[#7B8B6F]/65",
};

const DOT_COLORS: Partial<Record<BadgeVariant, string>> = {
  veg: "bg-[#7B8B6F]",
  nonveg: "bg-[#A44A3F]",
  egg: "bg-[#4A3728]",
  vegan: "bg-[#7B8B6F]",
};

export function Badge({
  variant = "oat",
  className = "",
  children,
  ...props
}: BadgeProps) {
  const dotColor = DOT_COLORS[variant];

  return (
    <span
      className={[
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium leading-5",
        VARIANT_CLASSES[variant],
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    >
      {dotColor ? (
        <span
          aria-hidden="true"
          className={`h-2 w-2 shrink-0 rounded-full ${dotColor}`}
        />
      ) : null}
      <span>{children}</span>
    </span>
  );
}
