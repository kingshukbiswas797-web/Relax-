import * as React from "react";

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  tone?: "warm" | "oat" | "mocha";
}

const TONE_CLASSES: Record<NonNullable<CardProps["tone"]>, string> = {
  warm: "bg-[#FAF6F0] text-[#2A2A2A] border border-[#4A3728]/15",
  oat: "bg-[#F5EFE6] text-[#2A2A2A] border border-[#4A3728]/18",
  mocha: "bg-[#4A3728] text-[#F5EFE6] border border-[#4A3728]",
};

export function Card({
  tone = "warm",
  className = "",
  children,
  ...props
}: CardProps) {
  return (
    <div
      className={[
        "rounded-xl",
        TONE_CLASSES[tone],
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  className = "",
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`px-5 pt-5 pb-3 ${className}`.trim()} {...props}>
      {children}
    </div>
  );
}

export function CardTitle({
  className = "",
  children,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={`font-serif text-xl font-semibold tracking-tight ${className}`.trim()}
      {...props}
    >
      {children}
    </h3>
  );
}

export function CardDescription({
  className = "",
  children,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={`mt-1 text-sm leading-relaxed text-[#2A2A2A]/80 ${className}`.trim()}
      {...props}
    >
      {children}
    </p>
  );
}

export function CardContent({
  className = "",
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`px-5 py-3 ${className}`.trim()} {...props}>
      {children}
    </div>
  );
}

export function CardFooter({
  className = "",
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`flex items-center justify-between gap-3 border-t border-[#4A3728]/10 px-5 py-3.5 ${className}`.trim()}
      {...props}
    >
      {children}
    </div>
  );
}
