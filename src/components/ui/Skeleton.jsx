export function Skeleton({ className = "" }) {
  return (
    <div
      aria-hidden="true"
      className={[
        "animate-pulse rounded-md bg-slate-200/80",
        className,
      ].join(" ")}
    />
  );
}

export function SkeletonCard() {
  return (
    <div className="rounded-xl border border-border bg-surface p-4 shadow-card space-y-3">
      <Skeleton className="h-36 w-full rounded-lg" />
      <Skeleton className="h-4 w-3/4" />
      <Skeleton className="h-3 w-1/2" />
      <div className="flex items-center justify-between pt-2">
        <Skeleton className="h-5 w-20" />
        <Skeleton className="h-9 w-24 rounded-lg" />
      </div>
    </div>
  );
}
