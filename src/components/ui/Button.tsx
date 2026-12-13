import * as React from "react";
import { Loader2 } from "lucide-react";

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  loadingText?: string;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-[#A44A3F] text-[#FAF6F0] border border-[#A44A3F] hover:bg-[#8B3D33] hover:border-[#8B3D33] active:bg-[#7A352C]",
  secondary:
    "bg-[#4A3728] text-[#FAF6F0] border border-[#4A3728] hover:bg-[#36271C] hover:border-[#36271C] active:bg-[#2A1E15]",
  outline:
    "bg-transparent text-[#4A3728] border border-[#4A3728]/35 hover:border-[#4A3728] hover:bg-[#FAF6F0]",
  ghost:
    "bg-transparent text-[#4A3728] border border-transparent hover:bg-[#E6DDD0]/60",
  danger:
    "bg-[#992B24] text-[#FAF6F0] border border-[#992B24] hover:bg-[#7D221C] hover:border-[#7D221C]",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "min-h-[40px] px-3.5 py-2 text-sm",
  md: "min-h-[44px] px-5 py-2.5 text-sm",
  lg: "min-h-[48px] px-6 py-3 text-base",
};

export function buttonVariants({
  variant = "primary",
  size = "md",
  className = "",
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
} = {}): string {
  return [
    "inline-flex items-center justify-center gap-2 rounded-md font-medium transition-colors duration-150",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A44A3F] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F5EFE6]",
    "disabled:pointer-events-none disabled:opacity-55 cursor-pointer",
    VARIANT_CLASSES[variant],
    SIZE_CLASSES[size],
    className,
  ]
    .filter(Boolean)
    .join(" ");
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = "primary",
      size = "md",
      isLoading = false,
      loadingText,
      disabled,
      className = "",
      type = "button",
      children,
      ...props
    },
    ref
  ) => {
    const isDisabled = disabled || isLoading;

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={isLoading || undefined}
        className={buttonVariants({ variant, size, className })}
        {...props}
      >
        {isLoading && <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />}
        <span>{isLoading && loadingText ? loadingText : children}</span>
      </button>
    );
  }
);

Button.displayName = "Button";
