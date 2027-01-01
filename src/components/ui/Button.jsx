import { forwardRef } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Loader2 } from "lucide-react";
import { getButtonMotion } from "../../lib/motion";

const VARIANT_CLASSES = {
  primary:
    "bg-brand-600 text-white hover:bg-brand-700 active:bg-brand-800 shadow-sm focus-visible:ring-brand-500",
  accent:
    "bg-accent text-navy font-semibold hover:bg-accent-600 active:bg-accent-600 shadow-sm focus-visible:ring-accent",
  secondary:
    "bg-navy text-white hover:bg-brand-800 active:bg-navy-900 shadow-sm focus-visible:ring-brand-500",
  outline:
    "border border-border-strong bg-surface text-ink hover:bg-surface-muted focus-visible:ring-brand-500",
  outlineDark:
    "border border-white/35 bg-white/10 text-white hover:bg-white/20 backdrop-blur-sm focus-visible:ring-white",
  ghost:
    "bg-transparent text-ink-muted hover:bg-surface-muted hover:text-ink focus-visible:ring-brand-500",
  danger:
    "bg-danger-600 text-white hover:bg-danger-700 shadow-sm focus-visible:ring-danger-600",
};

const SIZE_CLASSES = {
  sm: "h-9 px-3.5 text-xs rounded-lg gap-1.5",
  md: "h-10 px-4 text-sm rounded-xl gap-2",
  lg: "h-11 px-5 text-base rounded-xl gap-2",
};

export const Button = forwardRef(function Button(
  {
    variant = "primary",
    size = "md",
    isLoading = false,
    disabled = false,
    withArrow = false,
    className = "",
    type = "button",
    children,
    ...props
  },
  ref
) {
  const prefersReducedMotion = useReducedMotion();
  const isDisabled = disabled || isLoading;
  const motionProps = getButtonMotion(prefersReducedMotion, isDisabled);

  return (
    <motion.button
      ref={ref}
      type={type}
      disabled={isDisabled}
      {...motionProps}
      className={[
        "group inline-flex items-center justify-center font-medium transition-colors cursor-pointer",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
        "disabled:opacity-55 disabled:cursor-not-allowed",
        !isDisabled && !prefersReducedMotion
          ? "[&_.btn-arrow]:transition-transform [&_.btn-arrow]:duration-200 group-hover:[&_.btn-arrow]:translate-x-1"
          : "",
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary,
        SIZE_CLASSES[size] || SIZE_CLASSES.md,
        className,
      ].join(" ")}
      {...props}
    >
      {isLoading ? (
        <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
      ) : null}
      {children}
      {withArrow && !isLoading ? (
        <ArrowRight className="btn-arrow h-4 w-4 shrink-0" aria-hidden="true" />
      ) : null}
    </motion.button>
  );
});
