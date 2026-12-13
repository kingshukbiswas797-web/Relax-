import * as React from "react";
import { ChevronDown } from "lucide-react";

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  helperText?: string;
  error?: string;
  options?: SelectOption[];
  placeholder?: string;
  wrapperClassName?: string;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  (
    {
      id,
      label,
      helperText,
      error,
      options,
      placeholder,
      required,
      className = "",
      wrapperClassName = "",
      children,
      ...props
    },
    ref
  ) => {
    const generatedId = React.useId();
    const selectId = id ?? generatedId;
    const helperId = helperText ? `${selectId}-helper` : undefined;
    const errorId = error ? `${selectId}-error` : undefined;
    const describedBy =
      [errorId, helperId].filter(Boolean).join(" ") || undefined;

    return (
      <div className={`flex flex-col gap-1.5 ${wrapperClassName}`.trim()}>
        {label && (
          <label
            htmlFor={selectId}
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
        <div className="relative">
          <select
            ref={ref}
            id={selectId}
            required={required}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
            className={[
              "min-h-[44px] w-full appearance-none rounded-md border bg-[#FAF6F0] pl-3.5 pr-10 py-2.5 text-base text-[#2A2A2A]",
              "transition-colors duration-150",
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
          >
            {placeholder && (
              <option value="" disabled={required}>
                {placeholder}
              </option>
            )}
            {options
              ? options.map((opt) => (
                  <option
                    key={opt.value}
                    value={opt.value}
                    disabled={opt.disabled}
                  >
                    {opt.label}
                  </option>
                ))
              : children}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4A3728]"
            aria-hidden="true"
          />
        </div>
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

Select.displayName = "Select";
