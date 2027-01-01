import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Calendar, CheckCircle2, Info, Wrench } from "lucide-react";
import { api } from "../../lib/api";
import { addReplacementItemToCart, getCart } from "../../lib/cart";
import { formatKolkataDateLabel, getKolkataTodayIso } from "../../lib/date";
import { formatPaise } from "../../lib/format";
import {
  VEHICLE_GENERATIONS,
  VEHICLE_GENERATION_LABELS,
  VEHICLE_MODEL_LABELS,
  formatAppointmentVehicle,
  getModelsForGeneration,
  isValidGenerationModel,
} from "../../lib/parts";
import { Badge, Button, Drawer, Input, Skeleton, useToast } from "../ui";
import { SlotPickerGrid } from "./SlotPickerGrid";

export function ReplaceOnCenterDrawer({ part, isOpen, onClose }) {
  const { toast } = useToast();
  const todayIso = getKolkataTodayIso();

  const [mode, setMode] = useState("NEW_SLOT");
  const [generation, setGeneration] = useState("");
  const [model, setModel] = useState("");
  const [date, setDate] = useState(todayIso);
  const [timeSlot, setTimeSlot] = useState("");
  const [selectedAppointmentId, setSelectedAppointmentId] = useState("");
  const [formError, setFormError] = useState("");

  const availableModels = generation ? getModelsForGeneration(generation) : [];

  useEffect(() => {
    if (!isOpen || !part) return;
    setFormError("");
    const cart = getCart();
    const existing = cart.replacementSlot;

    if (existing?.mode === "EXISTING_APPOINTMENT" && existing.appointmentId) {
      setMode("EXISTING_APPOINTMENT");
      setSelectedAppointmentId(existing.appointmentId);
      setDate(todayIso);
      setTimeSlot("");
    } else if (existing?.mode === "NEW_SLOT") {
      setMode("NEW_SLOT");
      const nextGen = VEHICLE_GENERATIONS.includes(existing.generation)
        ? existing.generation
        : "";
      setGeneration(nextGen);
      setModel(
        nextGen && isValidGenerationModel(nextGen, existing.model)
          ? existing.model
          : ""
      );
      setDate(existing.date && existing.date >= todayIso ? existing.date : todayIso);
      setTimeSlot(existing.timeSlot || "");
      setSelectedAppointmentId("");
    } else {
      setMode("NEW_SLOT");
      setGeneration("");
      setModel("");
      setDate(todayIso);
      setTimeSlot("");
      setSelectedAppointmentId("");
    }
  }, [isOpen, part, todayIso]);

  const {
    data: upcomingAppointments = [],
    isLoading: isAppointmentsLoading,
  } = useQuery({
    queryKey: ["my-appointments-for-drawer"],
    queryFn: async () => {
      const res = await api.get("/appointments/my");
      const items = res.data?.data?.items ?? [];
      return items.filter(
        (appt) =>
          ["PENDING", "CONFIRMED"].includes(appt.status) &&
          appt.date >= todayIso
      );
    },
    enabled: isOpen && mode === "EXISTING_APPOINTMENT",
    staleTime: 30 * 1000,
    retry: 1,
  });

  if (!part) return null;

  const partPrice = part.finalPrice ?? 0;
  const laborCharge = part.laborCharge ?? 0;
  const gstPercent = part.gstPercent ?? 18;
  const taxableAmount = partPrice + laborCharge;
  const gstAmount = Math.round((taxableAmount * gstPercent) / 100);
  const estimatedTotal = taxableAmount + gstAmount;

  const cartHasReplacement = getCart().items.some(
    (item) => item.fulfillmentType === "REPLACE_AT_CENTER"
  );

  const handleSave = () => {
    setFormError("");

    if (mode === "NEW_SLOT") {
      if (!generation) {
        setFormError("Please select your scooter generation.");
        return;
      }
      if (!model || !isValidGenerationModel(generation, model)) {
        setFormError("Please select your scooter model.");
        return;
      }
      if (!date || date < todayIso) {
        setFormError("Please select today or a future date in IST.");
        return;
      }
      if (!timeSlot) {
        setFormError("Please choose an available time slot.");
        return;
      }

      addReplacementItemToCart(part, {
        mode: "NEW_SLOT",
        generation,
        model,
        date,
        timeSlot,
        notes: "",
      });

      toast({
        title: "Saved for Replace on Center",
        description: `${part.title} scheduled for ${formatKolkataDateLabel(date)} (${timeSlot}). Complete checkout to lock this slot.`,
        variant: "success",
      });
      onClose?.();
      return;
    }

    const chosenAppt = upcomingAppointments.find(
      (a) => (a.id || a._id) === selectedAppointmentId
    );
    if (!chosenAppt) {
      setFormError("Please select an existing upcoming appointment.");
      return;
    }

    addReplacementItemToCart(part, {
      mode: "EXISTING_APPOINTMENT",
      appointmentId: chosenAppt.id || chosenAppt._id,
      appointmentSummary: {
        date: chosenAppt.date,
        timeSlot: chosenAppt.timeSlot,
        generation: chosenAppt.generation,
        vehicleType: chosenAppt.vehicleType,
        model: chosenAppt.model,
        status: chosenAppt.status,
      },
    });

    toast({
      title: "Attached to existing appointment",
      description: `${part.title} will be installed during your ${formatKolkataDateLabel(chosenAppt.date)} (${chosenAppt.timeSlot}) visit.`,
      variant: "success",
    });
    onClose?.();
  };

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      title="Replace on Center"
      side="right"
      maxWidthClass="max-w-full sm:max-w-md"
    >
      <div className="space-y-5">
        <div className="rounded-xl border border-border bg-canvas p-3.5 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-ink-subtle">SKU: {part.sku}</span>
          </div>
          <h3 className="text-sm font-semibold text-ink pt-1">{part.title}</h3>
        </div>

        <div className="rounded-xl border border-border bg-surface p-3.5 space-y-2 text-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
            Estimated Installation Cost
          </p>
          <div className="flex items-center justify-between text-ink-muted">
            <span>Part price</span>
            <span className="font-medium text-ink">{formatPaise(partPrice)}</span>
          </div>
          <div className="flex items-center justify-between text-ink-muted">
            <span>Installation labor</span>
            <span className="font-medium text-ink">
              {laborCharge > 0 ? formatPaise(laborCharge) : "Included"}
            </span>
          </div>
          <div className="flex items-center justify-between text-ink-muted">
            <span>GST ({gstPercent}%)</span>
            <span className="font-medium text-ink">{formatPaise(gstAmount)}</span>
          </div>
          <div className="flex items-center justify-between border-t border-border pt-2 font-bold text-ink">
            <span>Estimated total</span>
            <span>{formatPaise(estimatedTotal)}</span>
          </div>
          <p className="text-[11px] text-ink-subtle">
            Final total is computed server-side at checkout. Saving here does not hold a bay slot yet.
          </p>
        </div>

        {cartHasReplacement ? (
          <div className="flex items-start gap-2 rounded-lg border border-sky-200 bg-info-50 p-3 text-xs text-info-700">
            <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              All Replace on Center items in your cart share one appointment slot. Updating the slot here updates it for your order.
            </span>
          </div>
        ) : null}

        <div className="grid grid-cols-2 gap-2 rounded-lg border border-border bg-surface-muted p-1">
          <button
            type="button"
            onClick={() => {
              setMode("NEW_SLOT");
              setFormError("");
            }}
            className={[
              "rounded-md px-2.5 py-2 text-xs font-semibold transition-colors cursor-pointer",
              mode === "NEW_SLOT"
                ? "bg-surface text-ink shadow-sm"
                : "text-ink-muted hover:text-ink",
            ].join(" ")}
          >
            Pick a new slot
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("EXISTING_APPOINTMENT");
              setFormError("");
            }}
            className={[
              "rounded-md px-2.5 py-2 text-xs font-semibold transition-colors cursor-pointer",
              mode === "EXISTING_APPOINTMENT"
                ? "bg-surface text-ink shadow-sm"
                : "text-ink-muted hover:text-ink",
            ].join(" ")}
          >
            Existing booking
          </button>
        </div>

        {mode === "NEW_SLOT" ? (
          <div className="space-y-4">
            <div>
              <label
                htmlFor="drawer-generation"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                Generation
              </label>
              <select
                id="drawer-generation"
                value={generation}
                onChange={(e) => {
                  setGeneration(e.target.value);
                  setModel("");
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
            </div>

            <div>
              <label
                htmlFor="drawer-model"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                Model
              </label>
              <select
                id="drawer-model"
                value={model}
                disabled={!generation}
                onChange={(e) => setModel(e.target.value)}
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
            </div>

            <Input
              label="Preferred date (IST)"
              type="date"
              min={todayIso}
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                setTimeSlot("");
              }}
              leftSlot={<Calendar className="h-4 w-4" aria-hidden="true" />}
            />

            <div className="space-y-1.5">
              <p className="text-sm font-medium text-ink">Select time slot</p>
              <SlotPickerGrid
                date={date}
                selectedSlot={timeSlot}
                onSelectSlot={setTimeSlot}
              />
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {isAppointmentsLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-16 w-full rounded-lg" />
                <Skeleton className="h-16 w-full rounded-lg" />
              </div>
            ) : upcomingAppointments.length === 0 ? (
              <div className="rounded-xl border border-border bg-surface-muted p-4 text-center space-y-2">
                <p className="text-xs text-ink-muted">
                  You have no upcoming Pending or Confirmed appointments to attach to.
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setMode("NEW_SLOT")}
                >
                  Pick a new slot instead
                </Button>
              </div>
            ) : (
              <div className="space-y-2">
                {upcomingAppointments.map((appt) => {
                  const id = appt.id || appt._id;
                  const isSelected = selectedAppointmentId === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setSelectedAppointmentId(id)}
                      className={[
                        "w-full rounded-xl border p-3 text-left transition-colors cursor-pointer space-y-1",
                        isSelected
                          ? "border-brand-600 bg-brand-50 ring-2 ring-brand-600/20"
                          : "border-border bg-surface hover:border-brand-300",
                      ].join(" ")}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-ink">
                          {formatKolkataDateLabel(appt.date)} · {appt.timeSlot}
                        </span>
                        <Badge variant="info">{appt.status}</Badge>
                      </div>
                      <p className="text-xs text-ink-muted">
                        {formatAppointmentVehicle(appt)}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {formError ? (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-danger-50 px-3 py-2 text-xs font-medium text-danger-700"
          >
            {formError}
          </div>
        ) : null}

        <div className="flex flex-col gap-2 border-t border-border pt-4 sm:flex-row">
          <Button variant="outline" onClick={onClose} className="sm:flex-1">
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSave} className="sm:flex-1">
            <Wrench className="h-4 w-4" aria-hidden="true" />
            Save to Cart
          </Button>
        </div>
      </div>
    </Drawer>
  );
}
