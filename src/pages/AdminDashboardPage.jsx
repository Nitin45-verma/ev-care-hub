import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, CalendarClock, IndianRupee, Wrench } from "lucide-react";
import { api, getApiErrorMessage } from "../lib/api";
import { formatPaise } from "../lib/format";
import { Badge, Skeleton } from "../components/ui";

export function AdminDashboardPage() {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["admin-dashboard"],
    queryFn: async () => {
      const res = await api.get("/admin/dashboard");
      return res.data?.data ?? null;
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink">Admin Dashboard</h1>
          <p className="text-sm text-ink-muted">
            Service center operations overview
          </p>
        </div>
        <Badge variant="brand">Admin Access</Badge>
      </div>

      {isError ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-danger-50 p-4 text-sm text-danger-700"
        >
          {getApiErrorMessage(error, "Unable to load admin dashboard.")}
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-surface p-4 shadow-card">
          <div className="flex items-center justify-between text-ink-subtle">
            <span className="text-xs font-medium">Paid Revenue</span>
            <IndianRupee className="h-4 w-4 text-brand-600" aria-hidden="true" />
          </div>
          {isLoading ? (
            <Skeleton className="mt-2 h-7 w-24" />
          ) : (
            <p className="mt-2 text-2xl font-bold tabular-nums text-ink">
              {formatPaise(data?.revenue?.totalPaise ?? 0)}
            </p>
          )}
          <p className="mt-1 text-xs text-ink-muted">
            {data?.revenue?.orderCount ?? 0} paid orders
          </p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-4 shadow-card">
          <div className="flex items-center justify-between text-ink-subtle">
            <span className="text-xs font-medium">Pending Appointments</span>
            <CalendarClock className="h-4 w-4 text-info-700" aria-hidden="true" />
          </div>
          {isLoading ? (
            <Skeleton className="mt-2 h-7 w-16" />
          ) : (
            <p className="mt-2 text-2xl font-bold tabular-nums text-ink">
              {data?.pendingAppointments?.count ?? 0}
            </p>
          )}
          <p className="mt-1 text-xs text-ink-muted">Awaiting confirmation</p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-4 shadow-card">
          <div className="flex items-center justify-between text-ink-subtle">
            <span className="text-xs font-medium">Low-Stock Parts</span>
            <AlertTriangle className="h-4 w-4 text-warning-700" aria-hidden="true" />
          </div>
          {isLoading ? (
            <Skeleton className="mt-2 h-7 w-16" />
          ) : (
            <p className="mt-2 text-2xl font-bold tabular-nums text-ink">
              {data?.lowStockParts?.count ?? 0}
            </p>
          )}
          <p className="mt-1 text-xs text-ink-muted">At or below threshold</p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-4 shadow-card">
          <div className="flex items-center justify-between text-ink-subtle">
            <span className="text-xs font-medium">Today&apos;s Replacement Queue</span>
            <Wrench className="h-4 w-4 text-brand-600" aria-hidden="true" />
          </div>
          {isLoading ? (
            <Skeleton className="mt-2 h-7 w-16" />
          ) : (
            <p className="mt-2 text-2xl font-bold tabular-nums text-ink">
              {data?.todaysReplacementQueue?.count ?? 0}
            </p>
          )}
          <p className="mt-1 text-xs text-ink-muted">
            {data?.todaysReplacementQueue?.date || "Today"}
          </p>
        </div>
      </div>
    </div>
  );
}
