import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Calendar,
  ChevronRight,
  FileText,
  Mail,
  Package,
  Phone,
  RotateCcw,
  Shield,
  User,
  Wrench,
} from "lucide-react";
import { api } from "../lib/api";
import { formatPaise } from "../lib/format";
import { formatKolkataDateLabel } from "../lib/date";
import { useAuth } from "../context/AuthContext";
import { Badge, Button, Skeleton, useToast } from "../components/ui";
import { AppointmentTimeline } from "../components/account/AppointmentTimeline";

const ACTIVE_APPT_STATUSES = new Set([
  "PENDING",
  "CONFIRMED",
  "IN_SERVICE",
  "READY",
]);

const ORDER_STATUS_BADGE = {
  PAYMENT_PENDING: { variant: "warning", label: "Payment Pending" },
  CONFIRMED: { variant: "info", label: "Confirmed" },
  PROCESSING: { variant: "brand", label: "Processing" },
  READY: { variant: "success", label: "Ready" },
  COMPLETED: { variant: "neutral", label: "Completed" },
  CANCELLED: { variant: "danger", label: "Cancelled" },
  REFUNDED: { variant: "neutral", label: "Refunded" },
};

const PAYMENT_STATUS_BADGE = {
  CREATED: { variant: "warning", label: "Unpaid" },
  PAID: { variant: "success", label: "Paid" },
  PARTIALLY_REFUNDED: { variant: "warning", label: "Partially Refunded" },
  FAILED: { variant: "danger", label: "Failed" },
  REFUNDED: { variant: "neutral", label: "Refunded" },
};

function formatOrderDate(iso) {
  if (!iso) return "";
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return "";
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(dt);
}

export function AccountPage() {
  const { user: authUser } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("all");
  const [showPastAppointments, setShowPastAppointments] = useState(false);
  const [cancellingId, setCancellingId] = useState(null);
  const [cancelErrors, setCancelErrors] = useState({});

  const { data: profile, isLoading: profileLoading } = useQuery({
    queryKey: ["auth-me"],
    queryFn: async () => {
      const res = await api.get("/auth/me");
      return res.data?.data?.user ?? null;
    },
    initialData: authUser || undefined,
  });

  const { data: appointments = [], isLoading: apptsLoading } = useQuery({
    queryKey: ["my-appointments"],
    queryFn: async () => {
      const res = await api.get("/appointments/my");
      return res.data?.data?.items ?? [];
    },
  });

  const { data: orders = [], isLoading: ordersLoading } = useQuery({
    queryKey: ["my-orders"],
    queryFn: async () => {
      const res = await api.get("/orders/my");
      return res.data?.data?.items ?? [];
    },
  });

  const cancelMutation = useMutation({
    mutationFn: async (appointmentId) => {
      setCancellingId(appointmentId);
      setCancelErrors((prev) => ({ ...prev, [appointmentId]: null }));
      const res = await api.patch(`/appointments/${appointmentId}/cancel`);
      return res.data?.data?.appointment;
    },
    onSuccess: () => {
      toast({
        title: "Appointment cancelled",
        description: "Your service slot has been released.",
        variant: "success",
      });
      queryClient.invalidateQueries({ queryKey: ["my-appointments"] });
      queryClient.invalidateQueries({ queryKey: ["my-orders"] });
    },
    onError: (err, appointmentId) => {
      const message =
        err?.response?.data?.error?.message ||
        "Could not cancel this appointment.";
      setCancelErrors((prev) => ({ ...prev, [appointmentId]: message }));
      toast({
        title: "Cancellation blocked",
        description: message,
        variant: "danger",
      });
      queryClient.invalidateQueries({ queryKey: ["my-appointments"] });
    },
    onSettled: () => {
      setCancellingId(null);
    },
  });

  const activeAppointments = appointments.filter((appt) =>
    ACTIVE_APPT_STATUSES.has(appt.status)
  );
  const pastAppointments = appointments.filter(
    (appt) => !ACTIVE_APPT_STATUSES.has(appt.status)
  );

  const showAppointmentsSection =
    activeTab === "all" || activeTab === "appointments";
  const showOrdersSection = activeTab === "all" || activeTab === "orders";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink">My Account</h1>
          <p className="text-sm text-ink-muted">
            Manage your service appointments, order history, and printable GST invoices
          </p>
        </div>
        {profile?.role ? (
          <Badge variant={profile.role === "admin" ? "brand" : "neutral"}>
            <Shield className="h-3.5 w-3.5" aria-hidden="true" />
            {profile.role}
          </Badge>
        ) : null}
      </div>

      {/* Profile card */}
      <div className="rounded-xl border border-border bg-surface p-5 shadow-card">
        {profileLoading && !profile ? (
          <div className="space-y-3">
            <Skeleton className="h-5 w-44" />
            <Skeleton className="h-4 w-64" />
          </div>
        ) : (
          <dl className="grid gap-4 sm:grid-cols-3">
            <div className="flex items-start gap-3">
              <User
                className="mt-0.5 h-4 w-4 text-brand-600 shrink-0"
                aria-hidden="true"
              />
              <div>
                <dt className="text-xs font-medium text-ink-subtle">Name</dt>
                <dd className="text-sm font-semibold text-ink">
                  {profile?.name}
                </dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Mail
                className="mt-0.5 h-4 w-4 text-brand-600 shrink-0"
                aria-hidden="true"
              />
              <div>
                <dt className="text-xs font-medium text-ink-subtle">Email</dt>
                <dd className="break-all text-sm font-semibold text-ink">
                  {profile?.email}
                </dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone
                className="mt-0.5 h-4 w-4 text-brand-600 shrink-0"
                aria-hidden="true"
              />
              <div>
                <dt className="text-xs font-medium text-ink-subtle">Mobile</dt>
                <dd className="text-sm font-semibold text-ink">
                  {profile?.phone || "—"}
                </dd>
              </div>
            </div>
          </dl>
        )}
      </div>

      {/* Filter tabs */}
      <div
        role="tablist"
        aria-label="Dashboard sections"
        className="flex flex-wrap gap-2 border-b border-border pb-3"
      >
        {[
          { id: "all", label: "Overview" },
          {
            id: "appointments",
            label: `Appointments (${appointments.length})`,
          },
          { id: "orders", label: `Orders (${orders.length})` },
        ].map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={[
                "rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors cursor-pointer",
                isActive
                  ? "bg-brand-600 text-white"
                  : "bg-surface text-ink-muted border border-border hover:bg-surface-muted hover:text-ink",
              ].join(" ")}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Appointments Section */}
      {showAppointmentsSection ? (
        <section aria-labelledby="appointments-heading" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2
                id="appointments-heading"
                className="text-lg font-bold text-ink"
              >
                Active Appointments
              </h2>
              <p className="text-xs text-ink-muted">
                Live service bay status and slot timeline
              </p>
            </div>
            <Link to="/appointments">
              <Button variant="secondary" size="sm">
                <Wrench className="h-4 w-4" aria-hidden="true" />
                Book Service
              </Button>
            </Link>
          </div>

          {apptsLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-36 w-full rounded-xl" />
              <Skeleton className="h-36 w-full rounded-xl" />
            </div>
          ) : activeAppointments.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-surface p-6 text-center space-y-2">
              <Calendar
                className="mx-auto h-7 w-7 text-ink-subtle"
                aria-hidden="true"
              />
              <p className="text-sm font-medium text-ink">
                No active service appointments
              </p>
              <p className="text-xs text-ink-muted">
                Book a routine service, diagnostic, or part installation slot anytime.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {activeAppointments.map((appt) => (
                <AppointmentTimeline
                  key={appt.id}
                  appointment={appt}
                  onCancel={(id) => cancelMutation.mutateAsync(id)}
                  isCancelling={cancellingId === appt.id}
                  cancelError={cancelErrors[appt.id]}
                />
              ))}
            </div>
          )}

          {pastAppointments.length > 0 ? (
            <div className="pt-1">
              <button
                type="button"
                onClick={() => setShowPastAppointments((prev) => !prev)}
                className="text-xs font-semibold text-brand-700 hover:text-brand-900 cursor-pointer"
              >
                {showPastAppointments
                  ? `Hide past appointments (${pastAppointments.length})`
                  : `Show past appointments (${pastAppointments.length})`}
              </button>
              {showPastAppointments ? (
                <div className="mt-3 space-y-3">
                  {pastAppointments.map((appt) => (
                    <AppointmentTimeline key={appt.id} appointment={appt} />
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}
        </section>
      ) : null}

      {/* Orders Section */}
      {showOrdersSection ? (
        <section aria-labelledby="orders-heading" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 id="orders-heading" className="text-lg font-bold text-ink">
                Order History
              </h2>
              <p className="text-xs text-ink-muted">
                View itemized receipts, refunds, and printable A4 GST invoices
              </p>
            </div>
            <Link to="/parts">
              <Button variant="secondary" size="sm">
                <Package className="h-4 w-4" aria-hidden="true" />
                Browse Parts
              </Button>
            </Link>
          </div>

          {ordersLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-28 w-full rounded-xl" />
              <Skeleton className="h-28 w-full rounded-xl" />
            </div>
          ) : orders.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-surface p-6 text-center space-y-2">
              <FileText
                className="mx-auto h-7 w-7 text-ink-subtle"
                aria-hidden="true"
              />
              <p className="text-sm font-medium text-ink">No orders yet</p>
              <p className="text-xs text-ink-muted">
                Your spare part purchases and center replacement orders will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {orders.map((order) => {
                const orderStatusInfo =
                  ORDER_STATUS_BADGE[order.orderStatus] ||
                  ORDER_STATUS_BADGE.PAYMENT_PENDING;
                const paymentStatusInfo =
                  PAYMENT_STATUS_BADGE[order.payment?.status] ||
                  PAYMENT_STATUS_BADGE.CREATED;

                const items = Array.isArray(order.items) ? order.items : [];
                const buyCount = items.filter(
                  (i) => i.fulfillmentType === "BUY"
                ).length;
                const replaceCount = items.filter(
                  (i) => i.fulfillmentType === "REPLACE_AT_CENTER"
                ).length;

                const refundAmount = order.payment?.refundAmount || 0;
                const isPartialRefund =
                  order.payment?.status === "PARTIALLY_REFUNDED";
                const netPaid = Math.max(0, order.grandTotal - refundAmount);

                return (
                  <div
                    key={order.id}
                    className="rounded-xl border border-border bg-surface p-4 sm:p-5 shadow-card space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-base font-bold text-ink">
                            #{order.orderNumber}
                          </span>
                          <Badge variant={orderStatusInfo.variant}>
                            {orderStatusInfo.label}
                          </Badge>
                          <Badge variant={paymentStatusInfo.variant}>
                            {paymentStatusInfo.label}
                          </Badge>
                        </div>
                        <p className="text-xs text-ink-muted">
                          Placed on {formatOrderDate(order.createdAt)}
                          {order.appointment
                            ? ` • Slot: ${formatKolkataDateLabel(order.appointment.date)} (${order.appointment.timeSlot})`
                            : ""}
                        </p>
                      </div>

                      <div className="text-left sm:text-right">
                        <p className="text-base font-bold text-ink">
                          {formatPaise(order.grandTotal)}
                        </p>
                        {isPartialRefund ? (
                          <p className="inline-flex items-center gap-1 text-xs font-medium text-warning-700">
                            <RotateCcw className="h-3 w-3" aria-hidden="true" />
                            Refunded {formatPaise(refundAmount)} • Net{" "}
                            {formatPaise(netPaid)}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-3">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                        {order.orderType === "SERVICE_DEPOSIT" ? (
                          <Badge variant="brand">Service Deposit</Badge>
                        ) : null}
                        {buyCount > 0 ? (
                          <Badge variant="info">{buyCount} Buy</Badge>
                        ) : null}
                        {replaceCount > 0 ? (
                          <Badge variant="brand">
                            {replaceCount} Replace at Center
                          </Badge>
                        ) : null}
                        {items.length > 0 ? (
                          <span className="truncate max-w-md">
                            {items
                              .map((i) => `${i.title} ×${i.qty}`)
                              .join(", ")}
                          </span>
                        ) : null}
                      </div>

                      <Link
                        to={`/account/orders/${order.id}`}
                        className="inline-flex items-center gap-1 rounded-lg bg-surface-muted px-3 py-1.5 text-xs font-semibold text-ink hover:bg-brand-50 hover:text-brand-700 transition-colors"
                      >
                        View Details &amp; Invoice
                        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      ) : null}
    </div>
  );
}
