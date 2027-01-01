import { useState } from "react";
import { Link } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Wrench,
} from "lucide-react";
import { api, getApiErrorMessage } from "../lib/api";
import { formatKolkataDateLabel, getKolkataTodayIso } from "../lib/date";
import {
  VEHICLE_GENERATIONS,
  VEHICLE_GENERATION_LABELS,
  VEHICLE_MODEL_LABELS,
  formatAppointmentVehicle,
  getModelsForGeneration,
  isValidGenerationModel,
} from "../lib/vehicles";
import { Badge, Button, Input, useToast } from "../components/ui";
import { SlotPickerGrid } from "../components/parts/SlotPickerGrid";

const SERVICE_OPTIONS = [
  { value: "ROUTINE", label: "Routine Servicing" },
  { value: "DIAGNOSTIC", label: "Battery / Electrical Diagnostic" },
  { value: "REPAIR", label: "Repair & Troubleshooting" },
  { value: "INSTALLATION", label: "Part Installation" },
];

export function AppointmentsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const todayIso = getKolkataTodayIso();

  const [generation, setGeneration] = useState("");
  const [model, setModel] = useState("");
  const [serviceType, setServiceType] = useState("ROUTINE");
  const [notes, setNotes] = useState("");
  const [date, setDate] = useState(todayIso);
  const [timeSlot, setTimeSlot] = useState("");
  const [slotsMeta, setSlotsMeta] = useState(null);

  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmedAppointment, setConfirmedAppointment] = useState(null);

  const availableModels = generation ? getModelsForGeneration(generation) : [];

  const validate = () => {
    const errors = {};
    if (!generation) {
      errors.generation = "Please select your scooter generation.";
    }
    if (!model || !isValidGenerationModel(generation, model)) {
      errors.model = "Please select your scooter model.";
    }
    if (!date || date < todayIso) {
      errors.date = "Please choose today or a future date (IST).";
    }
    if (!timeSlot) {
      errors.timeSlot = "Please select an available time slot.";
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitError("");
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      const res = await api.post("/appointments", {
        generation,
        model,
        serviceType,
        date,
        timeSlot,
        notes: notes.trim(),
      });

      const created = res.data?.data?.appointment;
      setConfirmedAppointment(created);
      queryClient.invalidateQueries({ queryKey: ["slots", date] });
      toast({
        title: "Service appointment booked",
        description: `${formatKolkataDateLabel(date)} at ${timeSlot}`,
        variant: "success",
      });
    } catch (error) {
      const code = error?.response?.data?.error?.code;
      const status = error?.response?.status;
      const isSlotLost =
        status === 409 ||
        ["SLOT_FULL", "SLOT_IN_PAST", "OUTSIDE_OPERATING_HOURS"].includes(code);

      if (isSlotLost) {
        setTimeSlot("");
        await queryClient.invalidateQueries({ queryKey: ["slots", date] });
        const msg =
          code === "SLOT_FULL"
            ? "That slot was just booked by another rider. Please pick another available slot."
            : code === "SLOT_IN_PAST"
              ? "That slot has already passed in IST. Please pick an upcoming slot."
              : getApiErrorMessage(
                  error,
                  "That slot is no longer available. The slot grid has been refreshed."
                );
        setSubmitError(msg);
        toast({
          title: "Slot unavailable",
          description: msg,
          variant: "warning",
        });
      } else {
        setSubmitError(
          getApiErrorMessage(error, "Could not book appointment. Please try again.")
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBookAnother = () => {
    setConfirmedAppointment(null);
    setTimeSlot("");
    setNotes("");
    setSubmitError("");
    setFieldErrors({});
  };

  if (confirmedAppointment) {
    return (
      <div className="mx-auto max-w-xl py-4">
        <div className="rounded-2xl border border-emerald-200 bg-surface p-6 shadow-card space-y-5 sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-success-50 text-success-700">
              <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-ink">Appointment Booked</h1>
              <p className="text-xs text-ink-muted">
                Status: {confirmedAppointment.status}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-canvas p-4 space-y-2 text-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-ink-muted">Vehicle</span>
              <span className="font-medium text-ink">
                {formatAppointmentVehicle(confirmedAppointment)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-ink-muted">Service</span>
              <span className="font-medium text-ink">
                {SERVICE_OPTIONS.find((s) => s.value === confirmedAppointment.serviceType)?.label ||
                  confirmedAppointment.serviceType}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-ink-muted">Date</span>
              <span className="font-medium text-ink">
                {formatKolkataDateLabel(confirmedAppointment.date)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-ink-muted">Time Slot (IST)</span>
              <Badge variant="brand">{confirmedAppointment.timeSlot}</Badge>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row">
            <Link to="/account" className="sm:flex-1">
              <Button variant="primary" className="w-full">
                View My Appointments
              </Button>
            </Link>
            <Button
              variant="outline"
              onClick={handleBookAnother}
              className="sm:flex-1"
            >
              Book Another Service
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const selectedVehicleLabel =
    generation && model
      ? `${VEHICLE_GENERATION_LABELS[generation]} · ${VEHICLE_MODEL_LABELS[model] || model}`
      : generation
        ? VEHICLE_GENERATION_LABELS[generation]
        : "—";
  const selectedServiceLabel =
    SERVICE_OPTIONS.find((s) => s.value === serviceType)?.label || serviceType;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          Book Service Appointment
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Reserve a service bay for your Ola Electric scooter. All times are in Asia/Kolkata (IST).
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="grid gap-6 lg:grid-cols-3 lg:items-start"
      >
        <div className="space-y-5 rounded-2xl border border-border bg-surface p-5 shadow-card lg:col-span-2 sm:p-6">
          {submitError ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-danger-50 p-3.5 text-sm text-danger-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{submitError}</span>
            </div>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="booking-generation"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                Generation
              </label>
              <select
                id="booking-generation"
                value={generation}
                onChange={(e) => {
                  setGeneration(e.target.value);
                  setModel("");
                  setFieldErrors((prev) => ({
                    ...prev,
                    generation: undefined,
                    model: undefined,
                  }));
                }}
                className="h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm text-ink focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
              >
                <option value="">Select generation</option>
                {VEHICLE_GENERATIONS.map((gen) => (
                  <option key={gen} value={gen}>
                    {VEHICLE_GENERATION_LABELS[gen]}
                  </option>
                ))}
              </select>
              {fieldErrors.generation ? (
                <p className="mt-1 text-xs font-medium text-danger-600">
                  {fieldErrors.generation}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="booking-model"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                Model
              </label>
              <select
                id="booking-model"
                value={model}
                disabled={!generation}
                onChange={(e) => {
                  setModel(e.target.value);
                  if (fieldErrors.model) {
                    setFieldErrors((prev) => ({ ...prev, model: undefined }));
                  }
                }}
                className="h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm text-ink disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-ink-subtle focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
              >
                <option value="">
                  {generation ? "Select model" : "Select generation first"}
                </option>
                {availableModels.map((modelKey) => (
                  <option key={modelKey} value={modelKey}>
                    {VEHICLE_MODEL_LABELS[modelKey]}
                  </option>
                ))}
              </select>
              {fieldErrors.model ? (
                <p className="mt-1 text-xs font-medium text-danger-600">
                  {fieldErrors.model}
                </p>
              ) : null}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="booking-service-type"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                Service type
              </label>
              <select
                id="booking-service-type"
                value={serviceType}
                onChange={(e) => setServiceType(e.target.value)}
                className="h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm text-ink focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
              >
                {SERVICE_OPTIONS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <Input
              label="Preferred date (IST)"
              type="date"
              min={todayIso}
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                setTimeSlot("");
                setSubmitError("");
                if (fieldErrors.date) {
                  setFieldErrors((prev) => ({ ...prev, date: undefined }));
                }
              }}
              error={fieldErrors.date}
              leftSlot={<Calendar className="h-4 w-4" aria-hidden="true" />}
            />
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-medium text-ink">Available time slots</p>
              {slotsMeta?.operatingHours ? (
                <span className="text-xs text-ink-subtle">
                  Hours: {slotsMeta.operatingHours.open} – {slotsMeta.operatingHours.close}
                </span>
              ) : null}
            </div>

            <SlotPickerGrid
              date={date}
              selectedSlot={timeSlot}
              onSelectSlot={(slot) => {
                setTimeSlot(slot);
                setSubmitError("");
                if (fieldErrors.timeSlot) {
                  setFieldErrors((prev) => ({ ...prev, timeSlot: undefined }));
                }
              }}
              onSlotsMeta={setSlotsMeta}
            />

            {fieldErrors.timeSlot ? (
              <p className="text-xs font-medium text-danger-600">
                {fieldErrors.timeSlot}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="booking-notes"
              className="mb-1.5 block text-sm font-medium text-ink"
            >
              Issue notes (optional)
            </label>
            <textarea
              id="booking-notes"
              rows={3}
              maxLength={1000}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Describe any noise, range drop, brake issue, or requested check..."
              className="w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-subtle focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
            />
          </div>
        </div>

        <aside className="rounded-2xl border border-border bg-surface p-5 shadow-card space-y-4 sm:p-6">
          <div className="flex items-center gap-2">
            <Wrench className="h-4 w-4 text-brand-600" aria-hidden="true" />
            <h2 className="text-base font-semibold text-ink">Booking Summary</h2>
          </div>

          <dl className="space-y-2.5 text-sm border-t border-border pt-3">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-ink-muted">Vehicle</dt>
              <dd className="font-medium text-ink text-right">{selectedVehicleLabel}</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-ink-muted">Service</dt>
              <dd className="font-medium text-ink text-right">{selectedServiceLabel}</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-ink-muted">Date</dt>
              <dd className="font-medium text-ink text-right">
                {date ? formatKolkataDateLabel(date) : "—"}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-ink-muted">Slot (IST)</dt>
              <dd className="font-medium text-ink text-right">
                {timeSlot ? (
                  <Badge variant="brand">
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    {timeSlot}
                  </Badge>
                ) : (
                  "Select a slot"
                )}
              </dd>
            </div>
          </dl>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            isLoading={isSubmitting}
            className="w-full"
          >
            Confirm Service Booking
          </Button>

          <p className="text-xs text-ink-subtle">
            Bay capacity is checked atomically when you submit. You can cancel pending or confirmed bookings from your account.
          </p>
        </aside>
      </form>
    </div>
  );
}
