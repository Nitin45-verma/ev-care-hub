import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  SlidersHorizontal,
  Wrench,
} from "lucide-react";
import { api, getApiErrorMessage } from "../lib/api";
import { formatKolkataDateLabel } from "../lib/date";
import { formatPaise } from "../lib/format";
import {
  VEHICLE_GENERATIONS,
  VEHICLE_GENERATION_LABELS,
  formatAppointmentVehicle,
} from "../lib/parts";
import { Badge, Button, Input, Modal, Skeleton, useToast } from "../components/ui";

const APPOINTMENT_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "IN_SERVICE",
  "READY",
  "COMPLETED",
  "CANCELLED",
];

const SERVICE_TYPES = ["ROUTINE", "DIAGNOSTIC", "REPAIR", "INSTALLATION"];

const TIME_SLOTS = [
  "09:00-10:00",
  "10:00-11:00",
  "11:00-12:00",
  "12:00-13:00",
  "13:00-14:00",
  "14:00-15:00",
  "15:00-16:00",
  "16:00-17:00",
  "17:00-18:00",
];

const ALLOWED_TRANSITIONS = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["IN_SERVICE", "CANCELLED"],
  IN_SERVICE: ["READY", "CANCELLED"],
  READY: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
};

const STATUS_BADGE_VARIANT = {
  PENDING: "warning",
  CONFIRMED: "info",
  IN_SERVICE: "brand",
  READY: "success",
  COMPLETED: "neutral",
  CANCELLED: "danger",
};

function buildEditState(appt) {
  if (!appt) {
    return {
      status: "PENDING",
      date: "",
      timeSlot: TIME_SLOTS[0],
      bayNumber: "",
      notes: "",
    };
  }
  return {
    status: appt.status,
    date: appt.date || "",
    timeSlot: appt.timeSlot || TIME_SLOTS[0],
    bayNumber:
      appt.bayNumber !== null && appt.bayNumber !== undefined
        ? String(appt.bayNumber)
        : "",
    notes: appt.notes || "",
  };
}

export function AdminBookingsPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [statusFilter, setStatusFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [vehicleFilter, setVehicleFilter] = useState("");
  const [serviceFilter, setServiceFilter] = useState("");
  const [page, setPage] = useState(1);

  const [serverWarning, setServerWarning] = useState("");
  const [editingAppt, setEditingAppt] = useState(null);
  const [form, setForm] = useState(() => buildEditState(null));
  const [formError, setFormError] = useState("");

  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: [
      "admin-appointments",
      { statusFilter, dateFilter, vehicleFilter, serviceFilter, page },
    ],
    queryFn: async () => {
      const params = { page, limit: 12 };
      if (statusFilter) params.status = statusFilter;
      if (dateFilter) params.date = dateFilter;
      if (vehicleFilter) params.generation = vehicleFilter;
      if (serviceFilter) params.serviceType = serviceFilter;

      const res = await api.get("/admin/appointments", { params });
      return (
        res.data?.data ?? {
          items: [],
          pagination: { page: 1, totalPages: 1, total: 0 },
        }
      );
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, payload }) => {
      const res = await api.patch(`/admin/appointments/${id}`, payload);
      return res.data?.data;
    },
    onSuccess: (result) => {
      if (result?.warning) {
        setServerWarning(result.warning);
        toast({
          title: "Appointment updated with warning",
          description: result.warning,
          variant: "warning",
        });
      } else {
        toast({
          title: "Appointment updated",
          description: `Status: ${result?.appointment?.status || "Updated"}`,
          variant: "success",
        });
      }
      setEditingAppt(null);
      setFormError("");
      queryClient.invalidateQueries({ queryKey: ["admin-appointments"] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
    },
    onError: (err) => {
      const msg = getApiErrorMessage(err, "Could not update appointment.");
      setFormError(msg);
      toast({
        title: "Update failed",
        description: msg,
        variant: "danger",
      });
    },
  });

  const appointments = data?.items ?? [];
  const pagination = data?.pagination ?? { page: 1, totalPages: 1, total: 0 };

  const openManageModal = (appt) => {
    setEditingAppt(appt);
    setForm(buildEditState(appt));
    setFormError("");
  };

  const handleQuickApprove = (appt) => {
    setServerWarning("");
    updateMutation.mutate({
      id: appt.id,
      payload: { status: "CONFIRMED" },
    });
  };

  const handleModalSubmit = (e) => {
    e.preventDefault();
    if (!editingAppt) return;
    setFormError("");
    setServerWarning("");

    const payload = {};
    if (form.status !== editingAppt.status) {
      payload.status = form.status;
    }
    if (form.date && form.date !== editingAppt.date) {
      payload.date = form.date;
    }
    if (form.timeSlot && form.timeSlot !== editingAppt.timeSlot) {
      payload.timeSlot = form.timeSlot;
    }

    const trimmedBay = form.bayNumber.trim();
    const parsedBay = trimmedBay === "" ? null : Number(trimmedBay);
    if (trimmedBay !== "" && (!Number.isInteger(parsedBay) || parsedBay < 1)) {
      setFormError("Bay number must be a positive integer (1 or higher), or blank to unassign.");
      return;
    }
    const existingBay =
      editingAppt.bayNumber !== null && editingAppt.bayNumber !== undefined
        ? editingAppt.bayNumber
        : null;
    if (parsedBay !== existingBay) {
      payload.bayNumber = parsedBay;
    }

    if ((form.notes ?? "") !== (editingAppt.notes ?? "")) {
      payload.notes = form.notes.trim();
    }

    if (Object.keys(payload).length === 0) {
      setFormError("No changes made.");
      return;
    }

    updateMutation.mutate({ id: editingAppt.id, payload });
  };

  const resetFilters = () => {
    setStatusFilter("");
    setDateFilter("");
    setVehicleFilter("");
    setServiceFilter("");
    setPage(1);
  };

  const isTerminal =
    editingAppt && ["COMPLETED", "CANCELLED"].includes(editingAppt.status);
  const availableNextStatuses = editingAppt
    ? [editingAppt.status, ...(ALLOWED_TRANSITIONS[editingAppt.status] || [])]
    : [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink">Bookings &amp; Bays</h1>
          <p className="text-sm text-ink-muted">
            Approve service appointments, assign service bays, reschedule slots,
            and track repair status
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
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setServerWarning("")}
          >
            Dismiss
          </Button>
        </div>
      ) : null}

      {/* Filters */}
      <div className="grid gap-3 rounded-xl border border-border bg-surface p-4 shadow-card sm:grid-cols-2 lg:grid-cols-5">
        <div>
          <label
            htmlFor="booking-status-filter"
            className="mb-1 block text-xs font-medium text-ink-muted"
          >
            Status
          </label>
          <select
            id="booking-status-filter"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-ink focus:border-brand-500 focus:outline-none"
          >
            <option value="">All statuses</option>
            {APPOINTMENT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="booking-date-filter"
            className="mb-1 block text-xs font-medium text-ink-muted"
          >
            Date
          </label>
          <input
            id="booking-date-filter"
            type="date"
            value={dateFilter}
            onChange={(e) => {
              setDateFilter(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-ink focus:border-brand-500 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="booking-vehicle-filter"
            className="mb-1 block text-xs font-medium text-ink-muted"
          >
            Generation
          </label>
          <select
            id="booking-vehicle-filter"
            value={vehicleFilter}
            onChange={(e) => {
              setVehicleFilter(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-ink focus:border-brand-500 focus:outline-none"
          >
            <option value="">All generations</option>
            {VEHICLE_GENERATIONS.map((gen) => (
              <option key={gen} value={gen}>
                {VEHICLE_GENERATION_LABELS[gen]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="booking-service-filter"
            className="mb-1 block text-xs font-medium text-ink-muted"
          >
            Service Type
          </label>
          <select
            id="booking-service-filter"
            value={serviceFilter}
            onChange={(e) => {
              setServiceFilter(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-ink focus:border-brand-500 focus:outline-none"
          >
            <option value="">All services</option>
            {SERVICE_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-end">
          <Button
            variant="secondary"
            size="sm"
            onClick={resetFilters}
            className="w-full"
          >
            Reset Filters
          </Button>
        </div>
      </div>

      {isError ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-danger-50 p-4 text-sm text-danger-700"
        >
          <span>{getApiErrorMessage(error, "Unable to load appointments.")}</span>
          <Button variant="secondary" size="sm" onClick={() => refetch()}>
            Try Again
          </Button>
        </div>
      ) : null}

      {/* Appointments list */}
      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-24 w-full rounded-xl" />
        </div>
      ) : appointments.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-surface p-8 text-center">
          <CalendarClock
            className="mx-auto mb-2 h-7 w-7 text-ink-subtle"
            aria-hidden="true"
          />
          <p className="text-sm font-medium text-ink">No appointments found</p>
          <p className="mt-1 text-xs text-ink-muted">
            Adjust filters or check back when customers book service slots.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {appointments.map((appt) => {
            const linkedOrder = appt.linkedOrderId;
            return (
              <div
                key={appt.id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-surface p-4 shadow-card sm:flex-row sm:items-center"
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={STATUS_BADGE_VARIANT[appt.status] || "neutral"}>
                      {appt.status}
                    </Badge>
                    <Badge variant="neutral">{appt.serviceType}</Badge>
                    <Badge variant={appt.bayNumber ? "brand" : "neutral"}>
                      <Wrench className="h-3 w-3" aria-hidden="true" />
                      {appt.bayNumber ? `Bay ${appt.bayNumber}` : "No bay"}
                    </Badge>
                    <span className="text-xs font-medium text-ink-muted">
                      {formatKolkataDateLabel(appt.date)} • {appt.timeSlot}
                    </span>
                  </div>

                  <p className="text-sm font-semibold text-ink">
                    {appt.userId?.name || "Customer"} —{" "}
                    {formatAppointmentVehicle(appt)}
                  </p>

                  <p className="text-xs text-ink-muted">
                    {appt.userId?.phone || "No phone"} •{" "}
                    {appt.userId?.email || "No email"}
                  </p>

                  {linkedOrder ? (
                    <p className="text-xs text-ink-muted">
                      Order:{" "}
                      <span className="font-mono font-medium text-ink">
                        {linkedOrder.orderNumber}
                      </span>{" "}
                      • {linkedOrder.orderStatus} • Payment:{" "}
                      {linkedOrder.payment?.status || "N/A"} (
                      {formatPaise(linkedOrder.grandTotal)})
                    </p>
                  ) : null}

                  {appt.notes ? (
                    <p className="text-xs text-ink-subtle">Notes: {appt.notes}</p>
                  ) : null}
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {appt.status === "PENDING" ? (
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() => handleQuickApprove(appt)}
                      disabled={updateMutation.isPending}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Approve
                    </Button>
                  ) : null}
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => openManageModal(appt)}
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                    Manage
                  </Button>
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

      {/* Manage / Reschedule / Assign Bay Modal */}
      <Modal
        isOpen={Boolean(editingAppt)}
        onClose={() => setEditingAppt(null)}
        title="Manage Appointment & Bay"
        description={
          editingAppt
            ? `${editingAppt.userId?.name || "Customer"} • ${editingAppt.model}`
            : ""
        }
      >
        <form onSubmit={handleModalSubmit} className="space-y-4">
          {formError ? (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-danger-50 p-3 text-xs text-danger-700"
            >
              {formError}
            </div>
          ) : null}

          <div>
            <label
              htmlFor="manage-appt-status"
              className="mb-1 block text-xs font-medium text-ink-muted"
            >
              Status
            </label>
            <select
              id="manage-appt-status"
              value={form.status}
              disabled={isTerminal}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, status: e.target.value }))
              }
              className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-ink focus:border-brand-500 focus:outline-none disabled:opacity-60"
            >
              {availableNextStatuses.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            {form.status === "CANCELLED" &&
            editingAppt?.status !== "CANCELLED" ? (
              <p className="mt-1 text-xs text-warning-700">
                Cancelling releases the slot and unassigns the bay. Linked paid
                orders are not auto-refunded.
              </p>
            ) : null}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="manage-appt-date"
                className="mb-1 block text-xs font-medium text-ink-muted"
              >
                Date (Asia/Kolkata)
              </label>
              <input
                id="manage-appt-date"
                type="date"
                value={form.date}
                disabled={isTerminal || form.status === "CANCELLED"}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, date: e.target.value }))
                }
                className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-ink focus:border-brand-500 focus:outline-none disabled:opacity-60"
              />
            </div>

            <div>
              <label
                htmlFor="manage-appt-slot"
                className="mb-1 block text-xs font-medium text-ink-muted"
              >
                Time Slot
              </label>
              <select
                id="manage-appt-slot"
                value={form.timeSlot}
                disabled={isTerminal || form.status === "CANCELLED"}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, timeSlot: e.target.value }))
                }
                className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-ink focus:border-brand-500 focus:outline-none disabled:opacity-60"
              >
                {TIME_SLOTS.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <Input
            id="manage-appt-bay"
            label="Bay Number (leave blank to unassign)"
            type="number"
            min="1"
            step="1"
            placeholder="e.g. 1"
            disabled={isTerminal || form.status === "CANCELLED"}
            value={form.bayNumber}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, bayNumber: e.target.value }))
            }
          />

          <div>
            <label
              htmlFor="manage-appt-notes"
              className="mb-1 block text-xs font-medium text-ink-muted"
            >
              Notes
            </label>
            <textarea
              id="manage-appt-notes"
              rows={3}
              maxLength={1000}
              value={form.notes}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, notes: e.target.value }))
              }
              className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-ink focus:border-brand-500 focus:outline-none"
              placeholder="Technician / bay notes..."
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setEditingAppt(null)}
            >
              Close
            </Button>
            <Button type="submit" disabled={updateMutation.isPending}>
              {updateMutation.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
