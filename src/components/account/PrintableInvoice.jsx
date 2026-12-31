import { formatKolkataDateLabel } from "../../lib/date";
import { formatPaise } from "../../lib/format";
import { VEHICLE_TYPE_LABELS } from "../../lib/parts";
import {
  BRAND_NAME,
  formatFullAddress,
  formatIndianPhone,
  getAllShopPhones,
} from "../../lib/shop";

const DELIVERY_LABELS = {
  PICKUP: "Center Pickup",
  SHIP: "Home Delivery",
  CENTER: "Service Center Installation",
};

function formatDateTimeIst(isoString) {
  if (!isoString) return "—";
  const dt = new Date(isoString);
  if (Number.isNaN(dt.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(dt);
}

function formatCenterAddress(address) {
  if (!address) return "";
  return [
    address.line1,
    address.line2,
    address.city,
    address.state,
    address.postalCode,
  ]
    .filter(Boolean)
    .join(", ");
}

export function PrintableInvoice({ order, customer, settings }) {
  if (!order) return null;

  const items = Array.isArray(order.items) ? order.items : [];
  const buyItems = items.filter((item) => item.fulfillmentType === "BUY");
  const replaceItems = items.filter(
    (item) => item.fulfillmentType === "REPLACE_AT_CENTER"
  );

  const refundAmount = order.payment?.refundAmount || 0;
  const hasRefund =
    refundAmount > 0 ||
    ["PARTIALLY_REFUNDED", "REFUNDED"].includes(order.payment?.status);
  const netPaid = Math.max(0, order.grandTotal - refundAmount);

  const centerName = settings?.centerName || BRAND_NAME;
  const centerAddress = formatFullAddress(settings?.address);
  const phones = getAllShopPhones(settings);
  const instagram = settings?.instagram || "";
  const gstLabel =
    typeof settings?.gstPercent === "number"
      ? `GST (${settings.gstPercent}%)`
      : "GST";

  return (
    <article className="print-invoice-root rounded-xl border border-border bg-surface p-6 sm:p-8 shadow-card print:rounded-none print:border-0 print:p-0 print:shadow-none">
      {/* Header */}
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-5">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-3">
            <img
              src="/brand/logo-full.png"
              alt={centerName}
              className="h-14 w-auto object-contain"
            />
          </div>
          <h2 className="text-lg font-bold text-navy">{centerName}</h2>
          {centerAddress ? (
            <p className="text-xs text-ink-muted max-w-md">{centerAddress}</p>
          ) : null}
          {phones.length > 0 ? (
            <p className="text-xs text-ink-muted">
              Phone: {phones.map(formatIndianPhone).join(" / ")}
            </p>
          ) : null}
          {instagram ? (
            <p className="text-xs text-ink-muted">Instagram: {instagram}</p>
          ) : null}
        </div>

        <div className="text-left sm:text-right space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">
            Tax Invoice / Receipt
          </p>
          <p className="text-base font-bold text-ink">#{order.orderNumber}</p>
          <p className="text-xs text-ink-muted">
            Order Date: {formatDateTimeIst(order.createdAt)}
          </p>
          <p className="text-xs text-ink-muted">
            Payment:{" "}
            <span className="font-semibold text-ink">
              {order.payment?.status || "CREATED"}
            </span>
            {order.payment?.paidAt
              ? ` • ${formatDateTimeIst(order.payment.paidAt)}`
              : ""}
          </p>
        </div>
      </header>

      {/* Customer & Fulfillment / Appointment Metadata */}
      <section className="grid gap-4 border-b border-border py-5 sm:grid-cols-2 break-inside-avoid">
        <div className="space-y-1 text-xs">
          <p className="font-semibold uppercase tracking-wider text-ink-subtle">
            Billed To
          </p>
          <p className="text-sm font-semibold text-ink">
            {order.shippingAddress?.name || customer?.name || "Customer"}
          </p>
          {customer?.email ? (
            <p className="text-ink-muted">{customer.email}</p>
          ) : null}
          {(order.shippingAddress?.phone || customer?.phone) ? (
            <p className="text-ink-muted">
              Phone: {order.shippingAddress?.phone || customer?.phone}
            </p>
          ) : null}
          {order.deliveryMethod === "SHIP" && order.shippingAddress ? (
            <p className="text-ink-muted pt-1">
              {[
                order.shippingAddress.line1,
                order.shippingAddress.line2,
                order.shippingAddress.city,
                order.shippingAddress.state,
                order.shippingAddress.postalCode,
              ]
                .filter(Boolean)
                .join(", ")}
            </p>
          ) : null}
        </div>

        <div className="space-y-1 text-xs sm:text-right">
          <p className="font-semibold uppercase tracking-wider text-ink-subtle">
            Order & Service Details
          </p>
          <p className="text-ink-muted">
            Fulfillment:{" "}
            <span className="font-medium text-ink">
              {DELIVERY_LABELS[order.deliveryMethod] || order.deliveryMethod}
            </span>
          </p>
          <p className="text-ink-muted">
            Order Status:{" "}
            <span className="font-medium text-ink">{order.orderStatus}</span>
          </p>
          {order.payment?.razorpayPaymentId ? (
            <p className="text-ink-muted">
              Payment ID:{" "}
              <span className="font-mono text-[11px] text-ink">
                {order.payment.razorpayPaymentId}
              </span>
            </p>
          ) : null}
          {order.appointment ? (
            <div className="pt-1 text-ink-muted">
              <p className="font-medium text-ink">
                Slot: {formatKolkataDateLabel(order.appointment.date)} •{" "}
                {order.appointment.timeSlot}
              </p>
              <p>
                {VEHICLE_TYPE_LABELS[order.appointment.vehicleType] ||
                  order.appointment.vehicleType}{" "}
                ({order.appointment.model})
                {order.appointment.bayNumber
                  ? ` • Bay #${order.appointment.bayNumber}`
                  : ""}
              </p>
            </div>
          ) : null}
        </div>
      </section>

      {/* Line Items */}
      <section className="space-y-5 py-5">
        {order.orderType === "SERVICE_DEPOSIT" && items.length === 0 ? (
          <div className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
              Service Booking Deposit
            </h3>
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs text-ink-subtle">
                  <th className="py-2 font-medium">Description</th>
                  <th className="py-2 text-right font-medium">Amount</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-border/60">
                  <td className="py-2.5 font-medium text-ink">
                    Service Appointment Deposit
                  </td>
                  <td className="py-2.5 text-right font-medium text-ink">
                    {formatPaise(order.subtotal)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        ) : null}

        {buyItems.length > 0 ? (
          <div className="space-y-2 break-inside-avoid">
            <div className="flex items-center gap-2">
              <span className="inline-block rounded bg-info-50 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-info-700">
                BUY
              </span>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                Parts Purchase (Buy Only)
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs text-ink-subtle">
                    <th className="py-2 pr-3 font-medium">Part</th>
                    <th className="py-2 px-2 text-right font-medium">Qty</th>
                    <th className="py-2 px-2 text-right font-medium">
                      Unit Price
                    </th>
                    <th className="py-2 px-2 text-right font-medium">
                      Discount
                    </th>
                    <th className="py-2 pl-2 text-right font-medium">
                      Line Total
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {buyItems.map((item, idx) => {
                    const lineGross = item.unitPrice * item.qty;
                    const lineNet = Math.max(
                      0,
                      lineGross - (item.discountApplied || 0)
                    );
                    return (
                      <tr
                        key={item._id || `${item.partId}-buy-${idx}`}
                        className="border-b border-border/60"
                      >
                        <td className="py-2.5 pr-3 font-medium text-ink">
                          {item.title}
                        </td>
                        <td className="py-2.5 px-2 text-right text-ink-muted">
                          {item.qty}
                        </td>
                        <td className="py-2.5 px-2 text-right text-ink-muted">
                          {formatPaise(item.unitPrice)}
                        </td>
                        <td className="py-2.5 px-2 text-right text-brand-700">
                          {item.discountApplied > 0
                            ? `-${formatPaise(item.discountApplied)}`
                            : "—"}
                        </td>
                        <td className="py-2.5 pl-2 text-right font-medium text-ink">
                          {formatPaise(lineNet)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}

        {replaceItems.length > 0 ? (
          <div className="space-y-2 break-inside-avoid">
            <div className="flex items-center gap-2">
              <span className="inline-block rounded bg-brand-50 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-brand-700">
                REPLACE AT CENTER
              </span>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                Center Replacement & Installation
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs text-ink-subtle">
                    <th className="py-2 pr-3 font-medium">Part</th>
                    <th className="py-2 px-2 text-right font-medium">Qty</th>
                    <th className="py-2 px-2 text-right font-medium">
                      Unit Price
                    </th>
                    <th className="py-2 px-2 text-right font-medium">
                      Discount
                    </th>
                    <th className="py-2 px-2 text-right font-medium">Labor</th>
                    <th className="py-2 pl-2 text-right font-medium">
                      Line Total
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {replaceItems.map((item, idx) => {
                    const lineGross = item.unitPrice * item.qty;
                    const lineNet =
                      Math.max(0, lineGross - (item.discountApplied || 0)) +
                      (item.laborCharge || 0);
                    return (
                      <tr
                        key={item._id || `${item.partId}-rep-${idx}`}
                        className="border-b border-border/60"
                      >
                        <td className="py-2.5 pr-3 font-medium text-ink">
                          {item.title}
                        </td>
                        <td className="py-2.5 px-2 text-right text-ink-muted">
                          {item.qty}
                        </td>
                        <td className="py-2.5 px-2 text-right text-ink-muted">
                          {formatPaise(item.unitPrice)}
                        </td>
                        <td className="py-2.5 px-2 text-right text-brand-700">
                          {item.discountApplied > 0
                            ? `-${formatPaise(item.discountApplied)}`
                            : "—"}
                        </td>
                        <td className="py-2.5 px-2 text-right text-ink-muted">
                          {item.laborCharge > 0
                            ? formatPaise(item.laborCharge)
                            : "—"}
                        </td>
                        <td className="py-2.5 pl-2 text-right font-medium text-ink">
                          {formatPaise(lineNet)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}
      </section>

      {/* Totals & Refunds */}
      <section className="flex flex-col items-end border-t border-border pt-5 break-inside-avoid">
        <dl className="w-full max-w-xs space-y-2 text-sm">
          <div className="flex justify-between text-ink-muted">
            <dt>
              {order.orderType === "SERVICE_DEPOSIT"
                ? "Deposit Subtotal"
                : "Parts Subtotal"}
            </dt>
            <dd className="font-medium text-ink">
              {formatPaise(order.subtotal)}
            </dd>
          </div>
          <div className="flex justify-between text-ink-muted">
            <dt>Discount</dt>
            <dd className="font-medium text-brand-700">
              {order.discountTotal > 0
                ? `-${formatPaise(order.discountTotal)}`
                : formatPaise(0)}
            </dd>
          </div>
          <div className="flex justify-between text-ink-muted">
            <dt>Installation / Labor</dt>
            <dd className="font-medium text-ink">
              {formatPaise(order.laborTotal)}
            </dd>
          </div>
          <div className="flex justify-between text-ink-muted">
            <dt>{gstLabel}</dt>
            <dd className="font-medium text-ink">
              {formatPaise(order.taxTotal)}
            </dd>
          </div>

          <div className="flex justify-between border-t border-border pt-2 text-base font-bold text-ink">
            <dt>Grand Total</dt>
            <dd>{formatPaise(order.grandTotal)}</dd>
          </div>

          {hasRefund ? (
            <>
              <div className="flex justify-between pt-1 text-sm text-danger-700">
                <dt>
                  Refunded (
                  {order.payment?.status === "PARTIALLY_REFUNDED"
                    ? "Partial"
                    : "Full"}
                  )
                </dt>
                <dd className="font-semibold">
                  -{formatPaise(refundAmount)}
                </dd>
              </div>
              <div className="flex justify-between border-t border-border/70 pt-2 text-sm font-bold text-ink">
                <dt>Net Paid</dt>
                <dd>{formatPaise(netPaid)}</dd>
              </div>
            </>
          ) : null}
        </dl>

        {hasRefund && order.payment?.refundReason ? (
          <p className="mt-3 text-xs text-ink-muted">
            Refund note: {order.payment.refundReason}
            {order.payment?.refundId ? ` (Ref: ${order.payment.refundId})` : ""}
          </p>
        ) : null}
      </section>

      <footer className="mt-8 border-t border-border/70 pt-4 text-center text-[11px] text-ink-subtle">
        Thank you for choosing {centerName}. This is a computer-generated invoice.
      </footer>
    </article>
  );
}
