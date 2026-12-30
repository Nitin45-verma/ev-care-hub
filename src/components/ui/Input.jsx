import { forwardRef, useId } from "react";

export const Input = forwardRef(function Input(
  {
    label,
    error,
    helperText,
    id,
    className = "",
    wrapperClassName = "",
    leftSlot,
    rightSlot,
    ...props
  },
  ref
) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const errorId = `${inputId}-error`;
  const helperId = `${inputId}-helper`;

  const describedBy = error ? errorId : helperText ? helperId : undefined;

  return (
    <div className={["w-full", wrapperClassName].join(" ")}>
      {label ? (
        <label
          htmlFor={inputId}
          className="mb-1.5 block text-sm font-medium text-ink"
        >
          {label}
        </label>
      ) : null}

      <div className="relative flex items-center">
        {leftSlot ? (
          <div className="pointer-events-none absolute left-3 flex items-center text-ink-subtle">
            {leftSlot}
          </div>
        ) : null}

        <input
          ref={ref}
          id={inputId}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={[
            "w-full h-10 rounded-lg border bg-surface px-3 text-sm text-ink placeholder:text-ink-subtle",
            "transition-colors focus:outline-none focus:ring-2 focus:ring-offset-0",
            leftSlot ? "pl-9" : "",
            rightSlot ? "pr-9" : "",
            error
              ? "border-danger-600 focus:border-danger-600 focus:ring-danger-600/20"
              : "border-border-strong focus:border-brand-600 focus:ring-brand-600/20",
            "disabled:bg-surface-muted disabled:text-ink-subtle disabled:cursor-not-allowed",
            className,
          ].join(" ")}
          {...props}
        />

        {rightSlot ? (
          <div className="absolute right-2.5 flex items-center">{rightSlot}</div>
        ) : null}
      </div>

      {error ? (
        <p id={errorId} className="mt-1.5 text-xs font-medium text-danger-600">
          {error}
        </p>
      ) : helperText ? (
        <p id={helperId} className="mt-1.5 text-xs text-ink-subtle">
          {helperText}
        </p>
      ) : null}
    </div>
  );
});
