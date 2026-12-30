import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  CalendarClock,
  IndianRupee,
  Package,
  RefreshCw,
  Wrench,
} from "lucide-react";
import { api, getApiErrorMessage } from "../lib/api";
import { formatKolkataDateLabel } from "../lib/date";
import { formatPaise } from "../lib/format";
import { VEHICLE_TYPE_LABELS } from "../lib/parts";
import { Badge, Button, Skeleton } from "../components/ui";

export function AdminDashboardPage() {
  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ["admin-dashboard"],
    queryFn: async () => {
      const res = await api.get("/admin/dashboard");
      return res.data?.data ?? null;
    },
  });

  const pendingItems = data?.pendingAppointments?.items ?? [];
  const lowStockItems = data?.lowStockParts?.items ?? [];
  const replacementQueue = data?.todaysReplacementQueue?.items ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink">Admin Dashboard</h1>
          <p className="text-sm text-ink-muted">
            Service center operations, revenue, and stock alerts
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
          >
            <RefreshCw
              className={["h-3.5 w-3.5", isFetching ? "animate-spin" : ""].join(" ")}
              aria-hidden="true"
            />
            Refresh
          </Button>
          <Badge variant="brand">Admin Access</Badge>
        </div>
      </div>

      {isError ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-danger-50 p-4 text-sm text-danger-700"
        >
          <span>
            {getApiErrorMessage(error, "Unable to load admin dashboard.")}
          </span>
          <Button variant="secondary" size="sm" onClick={() => refetch()}>
            Try Again
          </Button>
        </div>
      ) : null}

      {/* KPI cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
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
            {data?.todaysReplacementQueue?.date
              ? formatKolkataDateLabel(data.todaysReplacementQueue.date)
              : "Today"}
          </p>
        </div>
      </div>

      {/* Operational previews */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Low-stock parts */}
        <section className="rounded-xl border border-border bg-surface p-4 sm:p-5 shadow-card space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-ink">Low-Stock Alerts</h2>
            <Link
              to="/admin/parts"
              className="text-xs font-semibold text-brand-700 hover:text-brand-900"
            >
              Manage Parts →
            </Link>
          </div>

          {isLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-12 w-full rounded-lg" />
              <Skeleton className="h-12 w-full rounded-lg" />
            </div>
          ) : lowStockItems.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border p-4 text-center text-xs text-ink-muted">
              <Package className="mx-auto mb-1.5 h-5 w-5 text-ink-subtle" aria-hidden="true" />
              All active parts are above their low-stock thresholds.
            </div>
          ) : (
            <ul className="divide-y divide-border/70">
              {lowStockItems.slice(0, 6).map((part) => (
                <li
                  key={part.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-ink">{part.title}</p>
                    <p className="text-xs text-ink-muted">
                      SKU: {part.sku} • Threshold: {part.lowStockThreshold}
                    </p>
                  </div>
                  <Badge variant={part.isOutOfStock ? "danger" : "warning"}>
                    {part.availableStock} left
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Pending appointments */}
        <section className="rounded-xl border border-border bg-surface p-4 sm:p-5 shadow-card space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-ink">
              Pending Appointments
            </h2>
            <div className="flex items-center gap-2">
              <Badge variant="info">{pendingItems.length} shown</Badge>
              <Link
                to="/admin/bookings"
                className="text-xs font-semibold text-brand-700 hover:text-brand-900"
              >
                Manage Bookings →
              </Link>
            </div>
          </div>

          {isLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-12 w-full rounded-lg" />
              <Skeleton className="h-12 w-full rounded-lg" />
            </div>
          ) : pendingItems.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border p-4 text-center text-xs text-ink-muted">
              <CalendarClock
                className="mx-auto mb-1.5 h-5 w-5 text-ink-subtle"
                aria-hidden="true"
              />
              No pending appointments awaiting confirmation.
            </div>
          ) : (
            <ul className="divide-y divide-border/70">
              {pendingItems.slice(0, 6).map((appt) => (
                <li
                  key={appt._id || appt.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-ink">
                      {appt.userId?.name || "Customer"} • {appt.model}
                    </p>
                    <p className="text-xs text-ink-muted">
                      {formatKolkataDateLabel(appt.date)} • {appt.timeSlot} •{" "}
                      {VEHICLE_TYPE_LABELS[appt.vehicleType] || appt.vehicleType}
                    </p>
                  </div>
                  <Badge variant="warning">{appt.serviceType}</Badge>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Today's Replacement Queue */}
      <section className="rounded-xl border border-border bg-surface p-4 sm:p-5 shadow-card space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-bold text-ink">
            Today&apos;s Replace-at-Center Queue
          </h2>
          <div className="flex items-center gap-2">
            <Badge variant="brand">{replacementQueue.length} jobs</Badge>
            <Link
              to="/admin/orders"
              className="text-xs font-semibold text-brand-700 hover:text-brand-900"
            >
              Manage Orders →
            </Link>
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-14 w-full rounded-lg" />
            <Skeleton className="h-14 w-full rounded-lg" />
          </div>
        ) : replacementQueue.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border p-4 text-center text-xs text-ink-muted">
            <Wrench className="mx-auto mb-1.5 h-5 w-5 text-ink-subtle" aria-hidden="true" />
            No center replacement jobs scheduled for today.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs text-ink-subtle">
                  <th className="py-2 pr-3 font-medium">Order</th>
                  <th className="py-2 px-3 font-medium">Customer &amp; Vehicle</th>
                  <th className="py-2 px-3 font-medium">Slot</th>
                  <th className="py-2 pl-3 font-medium">Parts to Install</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {replacementQueue.map((job) => (
                  <tr key={job.orderId}>
                    <td className="py-2.5 pr-3 font-semibold text-ink">
                      #{job.orderNumber}
                    </td>
                    <td className="py-2.5 px-3">
                      <p className="font-medium text-ink">
                        {job.customer?.name || "Customer"}
                      </p>
                      <p className="text-xs text-ink-muted">
                        {job.appointment?.model}
                        {job.appointment?.bayNumber
                          ? ` • Bay #${job.appointment.bayNumber}`
                          : ""}
                      </p>
                    </td>
                    <td className="py-2.5 px-3 text-xs font-medium text-ink">
                      {job.appointment?.timeSlot}
                    </td>
                    <td className="py-2.5 pl-3 text-xs text-ink-muted">
                      {(job.replacementItems || [])
                        .map((item) => `${item.title} ×${item.qty}`)
                        .join(", ")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
