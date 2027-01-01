import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bike,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from "lucide-react";
import { api, getApiErrorMessage } from "../lib/api";
import { formatPaise } from "../lib/format";
import {
  SCOOTER_AVAILABILITY,
  SCOOTER_AVAILABILITY_LABELS,
  SCOOTER_AVAILABILITY_VARIANTS,
  SCOOTER_IMAGE_FALLBACK,
  getScooterImageUrl,
} from "../lib/scooters";
import { Badge, Button, Modal, Skeleton, useToast } from "../components/ui";
import { ScooterFormModal } from "../components/admin/ScooterFormModal";

export function AdminScootersPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [availability, setAvailability] = useState("");
  const [isActiveFilter, setIsActiveFilter] = useState("");
  const [page, setPage] = useState(1);

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingScooter, setEditingScooter] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["admin-scooters", { search, availability, isActiveFilter, page }],
    queryFn: async () => {
      const params = { page, limit: 10, sort: "newest" };
      if (search) params.search = search;
      if (availability) params.availability = availability;
      if (isActiveFilter) params.isActive = isActiveFilter;

      const res = await api.get("/admin/scooters", { params });
      return (
        res.data?.data ?? {
          items: [],
          pagination: { page: 1, totalPages: 1, total: 0 },
        }
      );
    },
  });

  const softDeleteMutation = useMutation({
    mutationFn: async (scooterId) => {
      await api.delete(`/admin/scooters/${scooterId}`);
    },
    onSuccess: () => {
      toast({
        title: "Scooter deactivated",
        description: "The scooter is hidden from the public showroom.",
        variant: "info",
      });
      setDeleteTarget(null);
      queryClient.invalidateQueries({ queryKey: ["admin-scooters"] });
      queryClient.invalidateQueries({ queryKey: ["public-scooters"] });
      queryClient.invalidateQueries({ queryKey: ["home-featured-scooters"] });
    },
    onError: (err) => {
      toast({
        title: "Deactivate failed",
        description: getApiErrorMessage(err, "Could not deactivate scooter."),
        variant: "danger",
      });
    },
  });

  const restoreMutation = useMutation({
    mutationFn: async (scooterId) => {
      await api.patch(`/admin/scooters/${scooterId}`, { isActive: true });
    },
    onSuccess: () => {
      toast({
        title: "Scooter restored",
        description: "The scooter is active on the showroom again.",
        variant: "success",
      });
      queryClient.invalidateQueries({ queryKey: ["admin-scooters"] });
      queryClient.invalidateQueries({ queryKey: ["public-scooters"] });
      queryClient.invalidateQueries({ queryKey: ["home-featured-scooters"] });
    },
    onError: (err) => {
      toast({
        title: "Restore failed",
        description: getApiErrorMessage(err, "Could not restore scooter."),
        variant: "danger",
      });
    },
  });

  const scooters = data?.items ?? [];
  const pagination = data?.pagination ?? { page: 1, totalPages: 1, total: 0 };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  const resetFilters = () => {
    setSearchInput("");
    setSearch("");
    setAvailability("");
    setIsActiveFilter("");
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-navy">
            Scooters Showroom
          </h1>
          <p className="text-sm text-ink-muted">
            Manage electric scooter models, pricing, specs, and showroom availability.
          </p>
        </div>
        <Button
          variant="accent"
          size="md"
          onClick={() => {
            setEditingScooter(null);
            setFormModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Scooter
        </Button>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-border bg-surface p-4 shadow-card">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <form onSubmit={handleSearchSubmit} className="flex gap-2 sm:col-span-2">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search model or brand..."
                aria-label="Search scooters"
                className="h-10 w-full rounded-xl border border-border-strong bg-canvas pl-9 pr-3 text-sm text-navy focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
              />
            </div>
            <Button type="submit" variant="primary" size="md">
              Search
            </Button>
          </form>

          <select
            value={availability}
            onChange={(e) => {
              setAvailability(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by availability"
            className="h-10 w-full rounded-xl border border-border-strong bg-canvas px-3 text-sm text-navy focus:border-brand-600 focus:outline-none"
          >
            <option value="">All Availability</option>
            {SCOOTER_AVAILABILITY.map((status) => (
              <option key={status} value={status}>
                {SCOOTER_AVAILABILITY_LABELS[status]}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-2">
            <select
              value={isActiveFilter}
              onChange={(e) => {
                setIsActiveFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by active status"
              className="h-10 flex-1 rounded-xl border border-border-strong bg-canvas px-3 text-sm text-navy focus:border-brand-600 focus:outline-none"
            >
              <option value="">All Visibility</option>
              <option value="true">Active Only</option>
              <option value="false">Inactive Only</option>
            </select>
            {(search || availability || isActiveFilter) ? (
              <Button variant="ghost" size="sm" onClick={resetFilters}>
                Reset
              </Button>
            ) : null}
          </div>
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, idx) => (
            <Skeleton key={idx} className="h-24 w-full rounded-2xl" />
          ))}
        </div>
      ) : isError ? (
        <div className="space-y-3 rounded-2xl border border-red-200 bg-danger-50 p-6 text-center">
          <p className="text-sm text-danger-700">
            {getApiErrorMessage(error, "Could not load scooters.")}
          </p>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Retry
          </Button>
        </div>
      ) : scooters.length === 0 ? (
        <div className="space-y-3 rounded-2xl border border-border bg-surface p-10 text-center shadow-card">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-tint text-brand-600">
            <Bike className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="text-sm text-ink-muted">No scooters match your filters.</p>
          <Button variant="outline" size="sm" onClick={resetFilters}>
            Reset filters
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {scooters.map((scooter) => {
            const id = scooter.id || scooter._id;
            const imgUrl = getScooterImageUrl(
              scooter.images?.[0]?.url,
              "tr=w-240,f-auto,q-80"
            );
            const availLabel =
              SCOOTER_AVAILABILITY_LABELS[scooter.availability] || "In Stock";
            const availVariant =
              SCOOTER_AVAILABILITY_VARIANTS[scooter.availability] || "success";

            return (
              <div
                key={id}
                className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-4 shadow-card sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-start gap-3.5">
                  <img
                    src={imgUrl}
                    alt={scooter.name}
                    onError={(e) => {
                      if (e.currentTarget.src !== SCOOTER_IMAGE_FALLBACK) {
                        e.currentTarget.src = SCOOTER_IMAGE_FALLBACK;
                      }
                    }}
                    className="h-16 w-20 shrink-0 rounded-xl border border-border bg-surface-muted object-cover"
                  />
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h2 className="font-display text-base font-bold text-navy">
                        {scooter.name}
                      </h2>
                      <Badge variant={availVariant}>{availLabel}</Badge>
                      {!scooter.isActive ? (
                        <Badge variant="neutral">Inactive</Badge>
                      ) : null}
                    </div>
                    <p className="text-xs text-ink-muted">
                      {scooter.brand} · {scooter.rangeKm} km · {scooter.topSpeed} km/h ·{" "}
                      {scooter.chargingHours} hrs
                    </p>
                    <p className="font-display text-sm font-bold text-navy tabular-nums">
                      {formatPaise(scooter.price)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setEditingScooter(scooter);
                      setFormModalOpen(true);
                    }}
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit
                  </Button>

                  {scooter.isActive ? (
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => setDeleteTarget(scooter)}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Deactivate
                    </Button>
                  ) : (
                    <Button
                      variant="primary"
                      size="sm"
                      isLoading={restoreMutation.isPending}
                      onClick={() => restoreMutation.mutate(id)}
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      Restore
                    </Button>
                  )}
                </div>
              </div>
            );
          })}

          {pagination.totalPages > 1 ? (
            <div className="flex items-center justify-center gap-3 pt-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                Prev
              </Button>
              <span className="text-xs font-semibold text-ink-muted tabular-nums">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= pagination.totalPages}
                onClick={() =>
                  setPage((p) => Math.min(pagination.totalPages, p + 1))
                }
              >
                Next
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          ) : null}
        </div>
      )}

      <ScooterFormModal
        isOpen={formModalOpen}
        onClose={() => {
          setFormModalOpen(false);
          setEditingScooter(null);
        }}
        scooter={editingScooter}
        onSaved={() => {
          queryClient.invalidateQueries({ queryKey: ["admin-scooters"] });
          queryClient.invalidateQueries({ queryKey: ["public-scooters"] });
          queryClient.invalidateQueries({ queryKey: ["home-featured-scooters"] });
        }}
      />

      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Deactivate Scooter"
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-ink-muted">
            Hide <span className="font-semibold text-navy">{deleteTarget?.name}</span> from
            the public showroom? You can restore it anytime.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              isLoading={softDeleteMutation.isPending}
              onClick={() =>
                softDeleteMutation.mutate(deleteTarget?.id || deleteTarget?._id)
              }
            >
              Deactivate
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
