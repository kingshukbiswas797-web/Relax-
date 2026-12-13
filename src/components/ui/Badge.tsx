import * as React from "react";

export type BadgeVariant =
  | "default"
  | "mocha"
  | "rust"
  | "sage"
  | "outline"
  | "veg"
  | "nonVeg"
  | "vegan"
  | "egg"
  | "pending"
  | "confirmed"
  | "cancelled";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  default: "bg-[#E6DDD0] text-[#4A3728] border-[#D5C8B6]",
  mocha: "bg-[#4A3728] text-[#FAF6F0] border-[#4A3728]",
  rust: "bg-[#A44A3F] text-[#FAF6F0] border-[#A44A3F]",
  sage: "bg-[#E8EDE4] text-[#4B5941] border-[#C8D3BE]",
  outline: "bg-transparent text-[#4A3728] border-[#4A3728]/35",
  veg: "bg-[#E8EDE4] text-[#3E5232] border-[#B6C7A8]",
  nonVeg: "bg-[#F8EAE8] text-[#8B3D33] border-[#E0B7B1]",
  vegan: "bg-[#E5EFE6] text-[#35553A] border-[#AEC9B3]",
  egg: "bg-[#F6EEDF] text-[#6B4A1B] border-[#DFCAA2]",
  pending: "bg-[#F6EEDF] text-[#6B4A1B] border-[#DFCAA2]",
  confirmed: "bg-[#E8EDE4] text-[#3E5232] border-[#B6C7A8]",
  cancelled: "bg-[#F8EAE8] text-[#8B3D33] border-[#E0B7B1]",
};

export function Badge({
  variant = "default",
  className = "",
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={[
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium leading-5 whitespace-nowrap",
        BADGE_CLASSES[variant],
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    >
      {children}
    </span>
  );
}
