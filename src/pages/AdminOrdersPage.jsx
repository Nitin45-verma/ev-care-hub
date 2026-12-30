import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Receipt,
  RefreshCw,
  RotateCcw,
  Search,
} from "lucide-react";
import { api, getApiErrorMessage } from "../lib/api";
import { formatKolkataDateLabel } from "../lib/date";
import { formatPaise } from "../lib/format";
import { Badge, Button, Input, Modal, Skeleton, useToast } from "../components/ui";

const ORDER_STATUSES = [
  "PAYMENT_PENDING",
  "CONFIRMED",
  "PROCESSING",
  "READY",
  "COMPLETED",
  "CANCELLED",
  "REFUNDED",
];

const PAYMENT_STATUSES = [
  "CREATED",
  "PAID",
  "FAILED",
  "PARTIALLY_REFUNDED",
  "REFUNDED",
];

const ALLOWED_ORDER_TRANSITIONS = {
  PAYMENT_PENDING: [],
  CONFIRMED: ["PROCESSING", "READY", "COMPLETED", "CANCELLED"],
  PROCESSING: ["READY", "COMPLETED", "CANCELLED"],
  READY: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
  REFUNDED: [],
};

const ORDER_STATUS_VARIANT = {
  PAYMENT_PENDING: "warning",
  CONFIRMED: "info",
  PROCESSING: "brand",
  READY: "success",
  COMPLETED: "neutral",
  CANCELLED: "danger",
  REFUNDED: "neutral",
};

const PAYMENT_STATUS_VARIANT = {
  CREATED: "warning",
  PAID: "success",
  FAILED: "danger",
  PARTIALLY_REFUNDED: "warning",
  REFUNDED: "neutral",
};

function paiseToRupeeInput(paise) {
  if (!Number.isFinite(paise) || paise <= 0) return "0";
  return paise % 100 === 0 ? String(paise / 100) : (paise / 100).toFixed(2);
}

function rupeesToPaise(val) {
  const num = Number(val);
  if (!Number.isFinite(num) || num <= 0) return null;
  return Math.round(num * 100);
}

export function AdminOrdersPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [orderStatus, setOrderStatus] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [fulfillmentType, setFulfillmentType] = useState("");
  const [deliveryMethod, setDeliveryMethod] = useState("");
  const [orderType, setOrderType] = useState("");
  const [page, setPage] = useState(1);

  const [serverWarning, setServerWarning] = useState("");
  const [cancelConfirmTarget, setCancelConfirmTarget] = useState(null);

  const [refundTarget, setRefundTarget] = useState(null);
  const [refundRupees, setRefundRupees] = useState("");
  const [refundReason, setRefundReason] = useState("");
  const [refundError, setRefundError] = useState("");

  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: [
      "admin-orders",
      {
        search,
        orderStatus,
        paymentStatus,
        fulfillmentType,
        deliveryMethod,
        orderType,
        page,
      },
    ],
    queryFn: async () => {
      const params = { page, limit: 10 };
      if (search) params.search = search;
      if (orderStatus) params.orderStatus = orderStatus;
      if (paymentStatus) params.paymentStatus = paymentStatus;
      if (fulfillmentType) params.fulfillmentType = fulfillmentType;
      if (deliveryMethod) params.deliveryMethod = deliveryMethod;
      if (orderType) params.orderType = orderType;

      const res = await api.get("/admin/orders", { params });
      return (
        res.data?.data ?? {
          items: [],
          pagination: { page: 1, totalPages: 1, total: 0 },
        }
      );
    },
  });

  const statusMutation = useMutation({
    mutationFn: async ({ id, nextStatus }) => {
      const res = await api.patch(`/admin/orders/${id}/status`, {
        orderStatus: nextStatus,
      });
      return res.data?.data;
    },
    onSuccess: (result) => {
      if (result?.warning) {
        setServerWarning(result.warning);
        toast({
          title: "Order updated with warning",
          description: result.warning,
          variant: "warning",
        });
      } else {
        toast({
          title: "Order status updated",
          description: `Order is now ${result?.order?.orderStatus || "updated"}.`,
          variant: "success",
        });
      }
      setCancelConfirmTarget(null);
      queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
    },
    onError: (err) => {
      toast({
        title: "Status update failed",
        description: getApiErrorMessage(err, "Could not update order status."),
        variant: "danger",
      });
    },
  });

  const refundMutation = useMutation({
    mutationFn: async ({ id, amount, reason }) => {
      const res = await api.post(`/admin/orders/${id}/refund`, {
        amount,
        reason,
      });
      return res.data?.data;
    },
    onSuccess: (result) => {
      const updated = result?.order;
      toast({
        title: "Refund initiated",
        description: `Payment status: ${updated?.payment?.status || "updated"}`,
        variant: "success",
      });
      setRefundTarget(null);
      setRefundError("");
      queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
    },
    onError: (err) => {
      const msg = getApiErrorMessage(err, "Could not process refund.");
      setRefundError(msg);
      toast({
        title: "Refund failed",
        description: msg,
        variant: "danger",
      });
    },
  });

  const orders = data?.items ?? [];
  const pagination = data?.pagination ?? { page: 1, totalPages: 1, total: 0 };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  const resetFilters = () => {
    setSearchInput("");
    setSearch("");
    setOrderStatus("");
    setPaymentStatus("");
    setFulfillmentType("");
    setDeliveryMethod("");
    setOrderType("");
    setPage(1);
  };

  const handleStatusSelect = (order, nextStatus) => {
    if (!nextStatus || nextStatus === order.orderStatus) return;
    setServerWarning("");
    if (
      nextStatus === "CANCELLED" &&
      ["PAID", "PARTIALLY_REFUNDED"].includes(order.payment?.status)
    ) {
      setCancelConfirmTarget(order);
      return;
    }
    statusMutation.mutate({ id: order.id, nextStatus });
  };

  const openRefundModal = (order) => {
    const refunded = order.payment?.refundAmount ?? 0;
    const remaining = Math.max(0, order.grandTotal - refunded);
    setRefundTarget(order);
    setRefundRupees(paiseToRupeeInput(remaining));
    setRefundReason("Customer requested refund");
    setRefundError("");
  };

  const handleRefundSubmit = (e) => {
    e.preventDefault();
    if (!refundTarget) return;
    setRefundError("");

    const refunded = refundTarget.payment?.refundAmount ?? 0;
    const remaining = Math.max(0, refundTarget.grandTotal - refunded);
    const amountPaise = rupeesToPaise(refundRupees);

    if (!amountPaise || amountPaise <= 0) {
      setRefundError("Enter a valid positive refund amount in rupees.");
      return;
    }
    if (amountPaise > remaining) {
      setRefundError(
        `Refund amount cannot exceed remaining refundable balance (${formatPaise(remaining)}).`
      );
      return;
    }
    if (!refundReason.trim() || refundReason.trim().length < 2) {
      setRefundError("Please enter a refund reason (at least 2 characters).");
      return;
    }

    refundMutation.mutate({
      id: refundTarget.id,
      amount: amountPaise,
      reason: refundReason.trim(),
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink">Orders &amp; Payments</h1>
          <p className="text-sm text-ink-muted">
            Filter orders, inspect Razorpay IDs, update fulfillment status, and
            issue full or partial refunds
          </p>
        </div>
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
      </div>

      {serverWarning ? (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-xl border border-amber-300 bg-warning-50 p-4 text-sm text-warning-700"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold">Server Warning</p>
              <p className="mt-0.5">{serverWarning}</p>
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={() => setServerWarning("")}>
            Dismiss
          </Button>
        </div>
      ) : null}

      {/* Filters */}
      <div className="space-y-3 rounded-xl border border-border bg-surface p-4 shadow-card">
        <form onSubmit={handleSearchSubmit} className="flex flex-wrap gap-2">
          <div className="relative min-w-[220px] flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search Order #, Razorpay Order ID, or Payment ID..."
              aria-label="Search orders"
              className="w-full rounded-lg border border-border bg-surface py-2 pl-9 pr-3 text-sm text-ink focus:border-brand-500 focus:outline-none"
            />
          </div>
          <Button type="submit" size="sm">
            Search
          </Button>
          <Button type="button" variant="secondary" size="sm" onClick={resetFilters}>
            Reset
          </Button>
        </form>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <select
            aria-label="Filter by order status"
            value={orderStatus}
            onChange={(e) => {
              setOrderStatus(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-ink focus:border-brand-500 focus:outline-none"
          >
            <option value="">All Order Statuses</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by payment status"
            value={paymentStatus}
            onChange={(e) => {
              setPaymentStatus(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-ink focus:border-brand-500 focus:outline-none"
          >
            <option value="">All Payment Statuses</option>
            {PAYMENT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by fulfillment type"
            value={fulfillmentType}
            onChange={(e) => {
              setFulfillmentType(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-ink focus:border-brand-500 focus:outline-none"
          >
            <option value="">All Fulfillment Types</option>
            <option value="BUY">BUY</option>
            <option value="REPLACE_AT_CENTER">REPLACE_AT_CENTER</option>
          </select>

          <select
            aria-label="Filter by delivery method"
            value={deliveryMethod}
            onChange={(e) => {
              setDeliveryMethod(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-ink focus:border-brand-500 focus:outline-none"
          >
            <option value="">All Delivery Methods</option>
            <option value="PICKUP">PICKUP</option>
            <option value="SHIP">SHIP</option>
            <option value="CENTER">CENTER</option>
          </select>

          <select
            aria-label="Filter by order type"
            value={orderType}
            onChange={(e) => {
              setOrderType(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-ink focus:border-brand-500 focus:outline-none"
          >
            <option value="">All Order Types</option>
            <option value="PARTS">PARTS</option>
            <option value="SERVICE_DEPOSIT">SERVICE_DEPOSIT</option>
          </select>
        </div>
      </div>

      {isError ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-danger-50 p-4 text-sm text-danger-700"
        >
          <span>{getApiErrorMessage(error, "Unable to load orders.")}</span>
          <Button variant="secondary" size="sm" onClick={() => refetch()}>
            Try Again
          </Button>
        </div>
      ) : null}

      {/* Orders list */}
      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-32 w-full rounded-xl" />
          <Skeleton className="h-32 w-full rounded-xl" />
          <Skeleton className="h-32 w-full rounded-xl" />
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-surface p-8 text-center">
          <Receipt
            className="mx-auto mb-2 h-7 w-7 text-ink-subtle"
            aria-hidden="true"
          />
          <p className="text-sm font-medium text-ink">No orders found</p>
          <p className="mt-1 text-xs text-ink-muted">
            Try clearing filters or searching by a different order/Razorpay ID.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => {
            const nextStatuses = ALLOWED_ORDER_TRANSITIONS[order.orderStatus] || [];
            const refunded = order.payment?.refundAmount ?? 0;
            const remainingRefundable = Math.max(0, order.grandTotal - refunded);
            const canRefund =
              ["PAID", "PARTIALLY_REFUNDED"].includes(order.payment?.status) &&
              order.orderStatus !== "REFUNDED" &&
              order.payment?.refundStatus !== "PENDING" &&
              Boolean(order.payment?.razorpayPaymentId) &&
              remainingRefundable > 0;

            return (
              <div
                key={order.id}
                className="rounded-xl border border-border bg-surface p-4 shadow-card space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-bold text-ink">
                        {order.orderNumber}
                      </span>
                      <Badge variant={ORDER_STATUS_VARIANT[order.orderStatus] || "neutral"}>
                        {order.orderStatus}
                      </Badge>
                      <Badge
                        variant={
                          PAYMENT_STATUS_VARIANT[order.payment?.status] || "neutral"
                        }
                      >
                        <CreditCard className="h-3 w-3" aria-hidden="true" />
                        {order.payment?.status || "CREATED"}
                      </Badge>
                      {order.payment?.refundStatus === "PENDING" ? (
                        <Badge variant="warning">Refund Pending</Badge>
                      ) : null}
                      <Badge variant="neutral">{order.deliveryMethod}</Badge>
                    </div>
                    <p className="text-xs text-ink-muted">
                      {order.userId?.name || "Customer"} •{" "}
                      {order.userId?.phone || "No phone"} •{" "}
                      {order.userId?.email || "No email"}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-base font-bold tabular-nums text-ink">
                      {formatPaise(order.grandTotal)}
                    </p>
                    {refunded > 0 ? (
                      <p className="text-xs text-warning-700 tabular-nums">
                        Refunded: {formatPaise(refunded)} • Left:{" "}
                        {formatPaise(remainingRefundable)}
                      </p>
                    ) : null}
                  </div>
                </div>

                {/* Items */}
                {Array.isArray(order.items) && order.items.length > 0 ? (
                  <ul className="divide-y divide-border/60 rounded-lg border border-border/70 bg-surface-muted/40 px-3 py-1 text-xs">
                    {order.items.map((item, idx) => (
                      <li
                        key={item._id || idx}
                        className="flex flex-wrap items-center justify-between gap-2 py-1.5"
                      >
                        <div className="flex items-center gap-2">
                          <Badge
                            variant={
                              item.fulfillmentType === "REPLACE_AT_CENTER"
                                ? "brand"
                                : "neutral"
                            }
                          >
                            {item.fulfillmentType}
                          </Badge>
                          <span className="font-medium text-ink">
                            {item.title} × {item.qty}
                          </span>
                        </div>
                        <span className="tabular-nums text-ink-muted">
                          {formatPaise(item.unitPrice * item.qty - item.discountApplied)}
                          {item.laborCharge > 0
                            ? ` + ${formatPaise(item.laborCharge * item.qty)} labor`
                            : ""}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-ink-muted">
                    Service deposit order (no line items)
                  </p>
                )}

                {/* Razorpay IDs & Linked Appointment */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-3 text-xs">
                  <div className="space-y-0.5 font-mono text-[11px] text-ink-muted">
                    <p>RZP Order: {order.payment?.razorpayOrderId || "—"}</p>
                    <p>RZP Payment: {order.payment?.razorpayPaymentId || "—"}</p>
                    {order.payment?.refundId ? (
                      <p>
                        Last Refund: {order.payment.refundId} (
                        {order.payment.refundStatus})
                      </p>
                    ) : null}
                    {order.appointmentId ? (
                      <p className="font-sans text-xs text-ink">
                        Appt: {formatKolkataDateLabel(order.appointmentId.date)} •{" "}
                        {order.appointmentId.timeSlot} ({order.appointmentId.status})
                        {order.appointmentId.bayNumber
                          ? ` • Bay ${order.appointmentId.bayNumber}`
                          : ""}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {nextStatuses.length > 0 ? (
                      <select
                        aria-label={`Update status for ${order.orderNumber}`}
                        value=""
                        disabled={statusMutation.isPending}
                        onChange={(e) => handleStatusSelect(order, e.target.value)}
                        className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-ink focus:border-brand-500 focus:outline-none"
                      >
                        <option value="" disabled>
                          Move status...
                        </option>
                        {nextStatuses.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    ) : null}

                    {canRefund ? (
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => openRefundModal(order)}
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        {refunded > 0 ? "Refund More" : "Refund"}
                      </Button>
                    ) : null}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {pagination.totalPages > 1 ? (
        <div className="flex items-center justify-between rounded-xl border border-border bg-surface px-4 py-3 text-xs text-ink-muted">
          <span>
            Page {pagination.page} of {pagination.totalPages} ({pagination.total}{" "}
            total)
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Prev
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={page >= pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </div>
        </div>
      ) : null}

      {/* Confirm cancelling a paid order */}
      <Modal
        isOpen={Boolean(cancelConfirmTarget)}
        onClose={() => setCancelConfirmTarget(null)}
        title="Cancel Paid Order?"
        description={
          cancelConfirmTarget
            ? `Order ${cancelConfirmTarget.orderNumber} has payment status ${cancelConfirmTarget.payment?.status}.`
            : ""
        }
        size="sm"
      >
        <div className="space-y-4 text-sm text-ink-muted">
          <p>
            Cancelling this order will <strong>not</strong> automatically refund
            the customer or restock parts. You can issue a refund separately
            afterward.
          </p>
          <div className="flex justify-end gap-2">
            <Button
              variant="secondary"
              onClick={() => setCancelConfirmTarget(null)}
            >
              Keep Order
            </Button>
            <Button
              variant="danger"
              disabled={statusMutation.isPending}
              onClick={() =>
                statusMutation.mutate({
                  id: cancelConfirmTarget.id,
                  nextStatus: "CANCELLED",
                })
              }
            >
              {statusMutation.isPending ? "Cancelling..." : "Confirm Cancel"}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Refund Confirmation Modal */}
      <Modal
        isOpen={Boolean(refundTarget)}
        onClose={() => setRefundTarget(null)}
        title="Confirm Razorpay Refund"
        description={
          refundTarget
            ? `Order ${refundTarget.orderNumber} • Payment ${refundTarget.payment?.razorpayPaymentId}`
            : ""
        }
      >
        {refundTarget ? (
          <form onSubmit={handleRefundSubmit} className="space-y-4">
            {refundError ? (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-danger-50 p-3 text-xs text-danger-700"
              >
                {refundError}
              </div>
            ) : null}

            <div className="rounded-lg border border-border bg-surface-muted/50 p-3 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-ink-muted">Paid Total:</span>
                <span className="font-semibold text-ink">
                  {formatPaise(refundTarget.grandTotal)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-muted">Already Refunded:</span>
                <span className="font-semibold text-ink">
                  {formatPaise(refundTarget.payment?.refundAmount ?? 0)}
                </span>
              </div>
              <div className="flex justify-between border-t border-border pt-1">
                <span className="font-medium text-ink">Remaining Refundable:</span>
                <span className="font-bold text-brand-700">
                  {formatPaise(
                    Math.max(
                      0,
                      refundTarget.grandTotal -
                        (refundTarget.payment?.refundAmount ?? 0)
                    )
                  )}
                </span>
              </div>
            </div>

            <Input
              id="refund-amount-rupees"
              label="Refund Amount (₹)"
              type="number"
              min="0.01"
              step="0.01"
              required
              value={refundRupees}
              onChange={(e) => setRefundRupees(e.target.value)}
            />

            <Input
              id="refund-reason"
              label="Refund Reason"
              type="text"
              required
              maxLength={240}
              value={refundReason}
              onChange={(e) => setRefundReason(e.target.value)}
              placeholder="e.g. Customer requested cancellation"
            />

            <p className="text-xs text-warning-700">
              Note: Issuing a refund through Razorpay does not automatically
              restock parts or release service slots.
            </p>

            <div className="flex justify-end gap-2 pt-1">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setRefundTarget(null)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="danger"
                disabled={refundMutation.isPending}
              >
                {refundMutation.isPending ? "Refunding..." : "Confirm Refund"}
              </Button>
            </div>
          </form>
        ) : null}
      </Modal>
    </div>
  );
}
