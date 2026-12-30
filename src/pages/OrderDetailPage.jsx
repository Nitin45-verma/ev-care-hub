import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Printer, AlertCircle, RotateCcw } from "lucide-react";
import { api } from "../lib/api";
import { formatPaise } from "../lib/format";
import { useAuth } from "../context/AuthContext";
import { Badge, Button, Skeleton } from "../components/ui";
import { PrintableInvoice } from "../components/account/PrintableInvoice";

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
  FAILED: { variant: "danger", label: "Payment Failed" },
  REFUNDED: { variant: "neutral", label: "Refunded" },
};

export function OrderDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();

  const {
    data: order,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ["my-order", id],
    queryFn: async () => {
      const res = await api.get(`/orders/${id}`);
      return res.data?.data?.order ?? null;
    },
    enabled: Boolean(id),
    retry: false,
  });

  const { data: settings } = useQuery({
    queryKey: ["public-settings"],
    queryFn: async () => {
      const res = await api.get("/settings");
      return res.data?.data?.settings ?? null;
    },
    staleTime: 5 * 60 * 1000,
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-44" />
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    );
  }

  if (isError || !order) {
    const message =
      error?.response?.data?.error?.message ||
      "We could not load this order. It may not exist or belong to another account.";

    return (
      <div className="space-y-4">
        <Link
          to="/account"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Account
        </Link>
        <div className="rounded-xl border border-red-200 bg-danger-50 p-6 text-danger-700 space-y-2">
          <div className="flex items-center gap-2 font-semibold">
            <AlertCircle className="h-5 w-5" aria-hidden="true" />
            <span>Order Unavailable</span>
          </div>
          <p className="text-sm">{message}</p>
        </div>
      </div>
    );
  }

  const orderStatusInfo =
    ORDER_STATUS_BADGE[order.orderStatus] || ORDER_STATUS_BADGE.PAYMENT_PENDING;
  const paymentStatusInfo =
    PAYMENT_STATUS_BADGE[order.payment?.status] || PAYMENT_STATUS_BADGE.CREATED;
  const refundAmount = order.payment?.refundAmount || 0;
  const isPartialRefund = order.payment?.status === "PARTIALLY_REFUNDED";

  return (
    <div className="space-y-5">
      {/* Screen-only toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/account"
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-sm font-medium text-ink-muted hover:bg-surface-muted hover:text-ink transition-colors"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Dashboard
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={orderStatusInfo.variant}>
              {orderStatusInfo.label}
            </Badge>
            <Badge variant={paymentStatusInfo.variant}>
              {paymentStatusInfo.label}
            </Badge>
          </div>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={() => window.print()}
        >
          <Printer className="h-4 w-4" aria-hidden="true" />
          Print / Save Invoice (A4)
        </Button>
      </div>

      {isPartialRefund ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-warning-50 p-4 text-sm text-warning-700 print:hidden"
        >
          <RotateCcw className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div className="space-y-0.5">
            <p className="font-semibold">
              Partial refund processed: {formatPaise(refundAmount)}
            </p>
            <p className="text-xs">
              Net paid amount is{" "}
              <span className="font-semibold">
                {formatPaise(Math.max(0, order.grandTotal - refundAmount))}
              </span>
              {order.payment?.refundReason
                ? ` — ${order.payment.refundReason}`
                : ""}
            </p>
          </div>
        </div>
      ) : null}

      <PrintableInvoice order={order} customer={user} settings={settings} />
    </div>
  );
}
