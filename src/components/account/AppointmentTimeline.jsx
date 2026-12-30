import { useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  Calendar,
  Check,
  Clock,
  Info,
  MapPin,
  Wrench,
  XCircle,
} from "lucide-react";
import { formatKolkataDateLabel } from "../../lib/date";
import { VEHICLE_TYPE_LABELS } from "../../lib/parts";
import { Badge, Button, Modal } from "../ui";

const TIMELINE_STEPS = [
  { key: "PENDING", label: "Pending" },
  { key: "CONFIRMED", label: "Confirmed" },
  { key: "IN_SERVICE", label: "In Service" },
  { key: "READY", label: "Ready" },
  { key: "COMPLETED", label: "Completed" },
];

const SERVICE_TYPE_LABELS = {
  ROUTINE: "Routine Service",
  DIAGNOSTIC: "Diagnostic",
  REPAIR: "Repair",
  INSTALLATION: "Part Installation",
};

export const APPOINTMENT_STATUS_BADGE = {
  PENDING: { variant: "warning", label: "Pending" },
  CONFIRMED: { variant: "info", label: "Confirmed" },
  IN_SERVICE: { variant: "brand", label: "In Service" },
  READY: { variant: "success", label: "Ready for Pickup" },
  COMPLETED: { variant: "neutral", label: "Completed" },
  CANCELLED: { variant: "danger", label: "Cancelled" },
};

export function AppointmentTimeline({
  appointment,
  onCancel,
  isCancelling = false,
  cancelError = null,
}) {
  const [confirmOpen, setConfirmOpen] = useState(false);

  const statusInfo =
    APPOINTMENT_STATUS_BADGE[appointment.status] ||
    APPOINTMENT_STATUS_BADGE.PENDING;
  const isCancelled = appointment.status === "CANCELLED";
  const isCancellableStatus =
    appointment.status === "PENDING" || appointment.status === "CONFIRMED";
  const currentStepIdx = TIMELINE_STEPS.findIndex(
    (step) => step.key === appointment.status
  );

  const paidOrderBlocked =
    isCancellableStatus && appointment.canCancel === false;

  const handleConfirmCancel = async () => {
    await onCancel?.(appointment.id);
    setConfirmOpen(false);
  };

  return (
    <div className="rounded-xl border border-border bg-surface p-4 sm:p-5 shadow-card space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold text-ink">
              {SERVICE_TYPE_LABELS[appointment.serviceType] ||
                appointment.serviceType}
            </h3>
            <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
            {appointment.bayNumber ? (
              <Badge variant="brand">
                <MapPin className="h-3 w-3" aria-hidden="true" />
                Bay #{appointment.bayNumber}
              </Badge>
            ) : null}
          </div>
          <p className="text-sm text-ink-muted">
            {VEHICLE_TYPE_LABELS[appointment.vehicleType] ||
              appointment.vehicleType}{" "}
            — <span className="font-medium text-ink">{appointment.model}</span>
          </p>
        </div>

        {appointment.linkedOrder ? (
          <Link
            to={`/account/orders/${appointment.linkedOrder.id}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-muted px-2.5 py-1 text-xs font-medium text-ink hover:border-brand-500 hover:text-brand-700 transition-colors"
          >
            Order #{appointment.linkedOrder.orderNumber}
          </Link>
        ) : null}
      </div>

      <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink-muted">
        <span className="inline-flex items-center gap-1.5">
          <Calendar className="h-4 w-4 text-brand-600" aria-hidden="true" />
          <span className="font-medium text-ink">
            {formatKolkataDateLabel(appointment.date)}
          </span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Clock className="h-4 w-4 text-brand-600" aria-hidden="true" />
          <span className="font-medium text-ink">{appointment.timeSlot}</span>
        </span>
        {appointment.notes ? (
          <span className="inline-flex items-center gap-1.5">
            <Wrench className="h-4 w-4 text-ink-subtle" aria-hidden="true" />
            <span>{appointment.notes}</span>
          </span>
        ) : null}
      </div>

      {/* Status timeline */}
      {isCancelled ? (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-danger-50 px-3 py-2 text-xs font-medium text-danger-700">
          <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>This appointment has been cancelled.</span>
        </div>
      ) : (
        <div aria-label="Appointment status timeline" className="pt-1">
          <ol className="grid grid-cols-5 gap-1 sm:gap-2">
            {TIMELINE_STEPS.map((step, index) => {
              const isCompleted =
                currentStepIdx > index || appointment.status === "COMPLETED";
              const isCurrent =
                currentStepIdx === index && appointment.status !== "COMPLETED";
              return (
                <li key={step.key} className="flex flex-col items-center gap-1.5">
                  <div className="flex w-full items-center">
                    <div
                      className={[
                        "h-0.5 flex-1",
                        index === 0
                          ? "bg-transparent"
                          : isCompleted || isCurrent
                            ? "bg-brand-500"
                            : "bg-border",
                      ].join(" ")}
                    />
                    <span
                      className={[
                        "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold transition-colors",
                        isCompleted
                          ? "border-brand-600 bg-brand-600 text-white"
                          : isCurrent
                            ? "border-brand-600 bg-brand-50 text-brand-700 ring-2 ring-brand-200"
                            : "border-border bg-surface text-ink-subtle",
                      ].join(" ")}
                    >
                      {isCompleted ? (
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        index + 1
                      )}
                    </span>
                    <div
                      className={[
                        "h-0.5 flex-1",
                        index === TIMELINE_STEPS.length - 1
                          ? "bg-transparent"
                          : isCompleted
                            ? "bg-brand-500"
                            : "bg-border",
                      ].join(" ")}
                    />
                  </div>
                  <span
                    className={[
                      "text-center text-[11px] leading-tight",
                      isCurrent || isCompleted
                        ? "font-semibold text-ink"
                        : "text-ink-subtle",
                    ].join(" ")}
                  >
                    {step.label}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      )}

      {/* Cancel / Paid order notice */}
      {paidOrderBlocked ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-warning-50 px-3 py-2.5 text-xs text-warning-700"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div className="space-y-0.5">
            <p className="font-semibold">
              Online cancellation unavailable for paid orders
            </p>
            <p>
              {appointment.cannotCancelReason ||
                "This appointment is linked to a paid order and cannot be cancelled online. Please contact our service center for assistance."}
            </p>
          </div>
        </div>
      ) : null}

      {cancelError ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-red-200 bg-danger-50 px-3 py-2 text-xs text-danger-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{cancelError}</span>
        </div>
      ) : null}

      {isCancellableStatus && !paidOrderBlocked ? (
        <div className="flex justify-end pt-1">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setConfirmOpen(true)}
            disabled={isCancelling}
          >
            Cancel Appointment
          </Button>
        </div>
      ) : null}

      <Modal
        isOpen={confirmOpen}
        onClose={() => !isCancelling && setConfirmOpen(false)}
        title="Cancel this appointment?"
        description={`${formatKolkataDateLabel(appointment.date)} • ${appointment.timeSlot} (${appointment.model})`}
        size="sm"
      >
        <p className="text-sm text-ink-muted">
          Cancelling releases your service slot. If this appointment is linked to an unpaid pending order, that pending order will also be cancelled.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setConfirmOpen(false)}
            disabled={isCancelling}
          >
            Keep Appointment
          </Button>
          <Button
            variant="danger"
            size="sm"
            isLoading={isCancelling}
            onClick={handleConfirmCancel}
          >
            Confirm Cancel
          </Button>
        </div>
      </Modal>
    </div>
  );
}
