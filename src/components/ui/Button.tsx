import * as React from "react";

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "sage";
export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-[#A44A3F] text-[#F5EFE6] border border-[#A44A3F] hover:bg-[#8E3E34] hover:border-[#8E3E34] active:bg-[#7A342B]",
  secondary:
    "bg-[#4A3728] text-[#F5EFE6] border border-[#4A3728] hover:bg-[#3A2B1F] hover:border-[#3A2B1F] active:bg-[#2D2118]",
  outline:
    "bg-transparent text-[#4A3728] border border-[#4A3728]/35 hover:bg-[#4A3728]/8 hover:border-[#4A3728]/60",
  ghost:
    "bg-transparent text-[#4A3728] border border-transparent hover:bg-[#4A3728]/8",
  sage:
    "bg-[#7B8B6F]/20 text-[#2A2A2A] border border-[#7B8B6F]/55 hover:bg-[#7B8B6F]/30",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "min-h-[38px] px-3.5 py-1.5 text-sm gap-1.5",
  md: "min-h-[44px] px-5 py-2.5 text-sm gap-2",
  lg: "min-h-[48px] px-6 py-3 text-base gap-2.5",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      variant = "primary",
      size = "md",
      loading = false,
      fullWidth = false,
      leftIcon,
      rightIcon,
      disabled,
      className = "",
      type = "button",
      children,
      ...props
    },
    ref
  ) {
    const isDisabled = Boolean(disabled || loading);

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        className={[
          "inline-flex items-center justify-center rounded-lg font-medium tracking-wide transition-colors duration-150",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A44A3F]",
          "disabled:cursor-not-allowed disabled:opacity-55",
          VARIANT_CLASSES[variant],
          SIZE_CLASSES[size],
          fullWidth ? "w-full" : "",
          className,
        ]
          .filter(Boolean)
          .join(" ")}
        {...props}
      >
        {loading ? (
          <span
            aria-hidden="true"
            className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
          />
        ) : (
          leftIcon
        )}
        <span>{children}</span>
        {!loading && rightIcon}
      </button>
    );
  }
);
