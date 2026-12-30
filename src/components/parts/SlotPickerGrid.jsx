import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { AlertCircle, Clock, RotateCcw } from "lucide-react";
import { api, getApiErrorMessage } from "../../lib/api";
import { formatKolkataDateLabel } from "../../lib/date";
import { Badge, Button, Skeleton } from "../ui";

export function SlotPickerGrid({
  date,
  selectedSlot,
  onSelectSlot,
  onSlotsMeta,
}) {
  const {
    data,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["slots", date],
    queryFn: async () => {
      const res = await api.get("/slots", { params: { date } });
      return res.data?.data ?? null;
    },
    enabled: Boolean(date),
    staleTime: 15 * 1000,
    retry: 1,
  });

  const slots = data?.slots ?? [];

  useEffect(() => {
    if (data && onSlotsMeta) {
      onSlotsMeta({
        slotCapacity: data.slotCapacity,
        operatingHours: data.operatingHours,
        timezone: data.timezone,
      });
    }
  }, [data, onSlotsMeta]);

  useEffect(() => {
    if (!selectedSlot || !slots.length) return;
    const match = slots.find((s) => s.timeSlot === selectedSlot);
    if (match && (match.isPast || !match.available || match.remainingCapacity <= 0)) {
      onSelectSlot?.("");
    }
  }, [slots, selectedSlot, onSelectSlot]);

  if (!date) {
    return (
      <p className="text-xs text-ink-muted">
        Select a date to view available service slots.
      </p>
    );
  }

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {Array.from({ length: 6 }).map((_, idx) => (
          <Skeleton key={idx} className="h-14 w-full rounded-lg" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-xl border border-red-200 bg-danger-50 p-4 text-center space-y-2">
        <div className="mx-auto flex h-8 w-8 items-center justify-center rounded-full bg-white text-danger-600">
          <AlertCircle className="h-4 w-4" aria-hidden="true" />
        </div>
        <p className="text-xs text-ink-muted">
          {getApiErrorMessage(error, "Unable to load slots for this date.")}
        </p>
        <Button variant="outline" size="sm" onClick={() => refetch()}>
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Retry
        </Button>
      </div>
    );
  }

  if (slots.length === 0) {
    return (
      <div className="rounded-xl border border-border bg-surface-muted p-4 text-center text-xs text-ink-muted">
        No slots configured for {formatKolkataDateLabel(date)}.
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-subtle">
        <span className="inline-flex items-center gap-1">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          {formatKolkataDateLabel(date)} (IST)
        </span>
        <button
          type="button"
          onClick={() => refetch()}
          disabled={isFetching}
          className="inline-flex items-center gap-1 font-medium text-brand-700 hover:text-brand-800 disabled:opacity-50 cursor-pointer"
        >
          <RotateCcw
            className={["h-3 w-3", isFetching ? "animate-spin" : ""].join(" ")}
            aria-hidden="true"
          />
          Refresh slots
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {slots.map((slot) => {
          const isDisabled =
            slot.isPast || !slot.available || slot.remainingCapacity <= 0;
          const isSelected = !isDisabled && selectedSlot === slot.timeSlot;

          return (
            <button
              key={slot.timeSlot}
              type="button"
              disabled={isDisabled}
              onClick={() => onSelectSlot?.(slot.timeSlot)}
              aria-pressed={isSelected}
              className={[
                "flex flex-col items-start justify-between gap-1 rounded-lg border p-2.5 text-left transition-colors",
                isDisabled
                  ? "border-border bg-surface-muted text-ink-subtle opacity-60 cursor-not-allowed"
                  : isSelected
                    ? "border-brand-600 bg-brand-50 text-brand-900 ring-2 ring-brand-600/20 cursor-pointer"
                    : "border-border bg-surface text-ink hover:border-brand-300 hover:bg-brand-50/40 cursor-pointer",
              ].join(" ")}
            >
              <span className="text-xs font-semibold">{slot.timeSlot}</span>
              {slot.isPast ? (
                <Badge variant="neutral" className="text-[10px] px-1.5 py-0">
                  Past
                </Badge>
              ) : isDisabled ? (
                <Badge variant="danger" className="text-[10px] px-1.5 py-0">
                  Full
                </Badge>
              ) : (
                <span className="text-[11px] font-medium text-brand-700">
                  {slot.remainingCapacity} of {slot.capacity} left
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
