const BADGE_VARIANTS = {
  neutral: "bg-surface-muted text-ink-muted border-border",
  brand: "bg-brand-50 text-brand-700 border-brand-200",
  accent: "bg-accent text-navy border-accent font-semibold",
  success: "bg-success-50 text-success-700 border-emerald-200",
  warning: "bg-warning-50 text-warning-700 border-amber-200",
  danger: "bg-danger-50 text-danger-700 border-red-200",
  info: "bg-info-50 text-info-700 border-brand-200",
};

export function Badge({ variant = "neutral", className = "", children }) {
  return (
    <span
      className={[
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        BADGE_VARIANTS[variant] || BADGE_VARIANTS.neutral,
        className,
      ].join(" ")}
    >
      {children}
    </span>
  );
}
