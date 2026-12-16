import * as React from "react";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  function Input({ label, hint, error, id, className = "", required, ...props }, ref) {
    const generatedId = React.useId();
    const inputId = id ?? generatedId;
    const hintId = hint ? `${inputId}-hint` : undefined;
    const errorId = error ? `${inputId}-error` : undefined;
    const describedBy = [errorId, hintId].filter(Boolean).join(" ") || undefined;

    return (
      <div className="w-full space-y-1.5">
        {label ? (
          <label
            htmlFor={inputId}
            className="block text-sm font-medium text-[#4A3728]"
          >
            {label}
            {required ? (
              <span className="ml-1 text-[#A44A3F]" aria-hidden="true">
                *
              </span>
            ) : null}
          </label>
        ) : null}

        <input
          ref={ref}
          id={inputId}
          required={required}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={describedBy}
          className={[
            "min-h-[44px] w-full rounded-lg border bg-[#FAF6F0] px-3.5 py-2.5 text-sm text-[#2A2A2A]",
            "placeholder:text-[#2A2A2A]/45",
            "transition-colors duration-150",
            "focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[#A44A3F]",
            error
              ? "border-[#A44A3F] focus-visible:border-[#A44A3F]"
              : "border-[#4A3728]/25 hover:border-[#4A3728]/45 focus-visible:border-[#A44A3F]",
            "disabled:cursor-not-allowed disabled:bg-[#EDE4D7] disabled:opacity-65",
            className,
          ]
            .filter(Boolean)
            .join(" ")}
          {...props}
        />

        {error ? (
          <p id={errorId} role="alert" className="text-xs font-medium text-[#A44A3F]">
            {error}
          </p>
        ) : null}
        {hint && !error ? (
          <p id={hintId} className="text-xs text-[#2A2A2A]/70">
            {hint}
          </p>
        ) : null}
      </div>
    );
  }
);
