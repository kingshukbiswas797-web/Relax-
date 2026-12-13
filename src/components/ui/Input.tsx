import * as React from "react";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  error?: string;
  wrapperClassName?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      id,
      label,
      helperText,
      error,
      required,
      className = "",
      wrapperClassName = "",
      ...props
    },
    ref
  ) => {
    const generatedId = React.useId();
    const inputId = id ?? generatedId;
    const helperId = helperText ? `${inputId}-helper` : undefined;
    const errorId = error ? `${inputId}-error` : undefined;
    const describedBy =
      [errorId, helperId].filter(Boolean).join(" ") || undefined;

    return (
      <div className={`flex flex-col gap-1.5 ${wrapperClassName}`.trim()}>
        {label && (
          <label
            htmlFor={inputId}
            className="text-sm font-medium text-[#4A3728]"
          >
            {label}
            {required && (
              <span className="ml-1 text-[#A44A3F]" aria-hidden="true">
                *
              </span>
            )}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={[
            "min-h-[44px] w-full rounded-md border bg-[#FAF6F0] px-3.5 py-2.5 text-base text-[#2A2A2A]",
            "placeholder:text-[#7A6F66] transition-colors duration-150",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A44A3F] focus-visible:ring-offset-1 focus-visible:ring-offset-[#F5EFE6]",
            "disabled:cursor-not-allowed disabled:bg-[#E6DDD0]/50 disabled:opacity-65",
            error
              ? "border-[#A44A3F] focus-visible:ring-[#A44A3F]"
              : "border-[#D5C8B6] hover:border-[#4A3728]/50",
            className,
          ]
            .filter(Boolean)
            .join(" ")}
          {...props}
        />
        {helperText && !error && (
          <p id={helperId} className="text-xs text-[#5C534B]">
            {helperText}
          </p>
        )}
        {error && (
          <p id={errorId} role="alert" className="text-xs font-medium text-[#8B3D33]">
            {error}
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = "Input";
