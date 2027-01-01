import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  Pencil,
  Phone,
  RotateCcw,
  Search,
} from "lucide-react";
import { api, getApiErrorMessage } from "../lib/api";
import {
  ENQUIRY_STATUS_LABELS,
  ENQUIRY_STATUS_VARIANTS,
  ENQUIRY_STATUSES,
  ENQUIRY_TYPE_LABELS,
  ENQUIRY_TYPES,
} from "../lib/scooters";
import { formatIndianPhone, toTelHref } from "../lib/shop";
import { Badge, Button, Modal, Skeleton, useToast } from "../components/ui";

export function AdminEnquiriesPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);

  const [editing, setEditing] = useState(null);
  const [editStatus, setEditStatus] = useState("NEW");
  const [editDate, setEditDate] = useState("");
  const [editNotes, setEditNotes] = useState("");

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["admin-enquiries", { search, typeFilter, statusFilter, page }],
    queryFn: async () => {
      const params = { page, limit: 20 };
      if (search) params.search = search;
      if (typeFilter) params.type = typeFilter;
      if (statusFilter) params.status = statusFilter;

      const res = await api.get("/admin/enquiries", { params });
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
      const res = await api.patch(`/admin/enquiries/${id}`, payload);
      return res.data?.data?.enquiry;
    },
    onSuccess: () => {
      toast({
        title: "Enquiry updated",
        variant: "success",
      });
      setEditing(null);
      queryClient.invalidateQueries({ queryKey: ["admin-enquiries"] });
    },
    onError: (err) => {
      toast({
        title: "Update failed",
        description: getApiErrorMessage(err, "Could not update enquiry."),
        variant: "danger",
      });
    },
  });

  const openEditModal = (enquiry) => {
    setEditing(enquiry);
    setEditStatus(enquiry.status || "NEW");
    setEditDate(enquiry.preferredDate || "");
    setEditNotes(enquiry.adminNotes || "");
  };

  const handleSaveEdit = (e) => {
    e.preventDefault();
    if (!editing) return;
    const id = editing.id || editing._id;
    updateMutation.mutate({
      id,
      payload: {
        status: editStatus,
        preferredDate: editDate ? editDate : null,
        adminNotes: editNotes.trim(),
      },
    });
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  const resetFilters = () => {
    setSearchInput("");
    setSearch("");
    setTypeFilter("");
    setStatusFilter("");
    setPage(1);
  };

  const enquiries = data?.items ?? [];
  const pagination = data?.pagination ?? { page: 1, totalPages: 1, total: 0 };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-navy">
          Test Rides &amp; Enquiries
        </h1>
        <p className="text-sm text-ink-muted">
          Review showroom test ride requests and general customer enquiries.
        </p>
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
                placeholder="Search customer name or phone..."
                aria-label="Search enquiries"
                className="h-10 w-full rounded-xl border border-border-strong bg-canvas pl-9 pr-3 text-sm text-navy focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
              />
            </div>
            <Button type="submit" variant="primary" size="md">
              Search
            </Button>
          </form>

          <select
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by enquiry type"
            className="h-10 w-full rounded-xl border border-border-strong bg-canvas px-3 text-sm text-navy focus:border-brand-600 focus:outline-none"
          >
            <option value="">All Types</option>
            {ENQUIRY_TYPES.map((t) => (
              <option key={t} value={t}>
                {ENQUIRY_TYPE_LABELS[t]}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by enquiry status"
              className="h-10 flex-1 rounded-xl border border-border-strong bg-canvas px-3 text-sm text-navy focus:border-brand-600 focus:outline-none"
            >
              <option value="">All Statuses</option>
              {ENQUIRY_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {ENQUIRY_STATUS_LABELS[s]}
                </option>
              ))}
            </select>
            {(search || typeFilter || statusFilter) ? (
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
            <Skeleton key={idx} className="h-28 w-full rounded-2xl" />
          ))}
        </div>
      ) : isError ? (
        <div className="space-y-3 rounded-2xl border border-red-200 bg-danger-50 p-6 text-center">
          <p className="text-sm text-danger-700">
            {getApiErrorMessage(error, "Could not load enquiries.")}
          </p>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Retry
          </Button>
        </div>
      ) : enquiries.length === 0 ? (
        <div className="space-y-3 rounded-2xl border border-border bg-surface p-10 text-center shadow-card">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-tint text-brand-600">
            <MessageSquare className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="text-sm text-ink-muted">No enquiries match your filters.</p>
          {(search || typeFilter || statusFilter) ? (
            <Button variant="outline" size="sm" onClick={resetFilters}>
              Reset filters
            </Button>
          ) : null}
        </div>
      ) : (
        <div className="space-y-3">
          {enquiries.map((item) => {
            const id = item.id || item._id;
            const statusVariant =
              ENQUIRY_STATUS_VARIANTS[item.status] || "neutral";
            const statusLabel = ENQUIRY_STATUS_LABELS[item.status] || item.status;
            const typeLabel = ENQUIRY_TYPE_LABELS[item.type] || item.type;

            return (
              <div
                key={id}
                className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-4 shadow-card sm:flex-row sm:items-start sm:justify-between sm:p-5"
              >
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-base font-bold text-navy">
                      {item.name}
                    </h2>
                    <Badge variant={item.type === "TEST_RIDE" ? "accent" : "info"}>
                      {typeLabel}
                    </Badge>
                    <Badge variant={statusVariant}>{statusLabel}</Badge>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-muted">
                    <a
                      href={toTelHref(item.phone)}
                      className="inline-flex items-center gap-1 font-semibold text-brand-600 hover:underline tabular-nums"
                    >
                      <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                      {formatIndianPhone(item.phone)}
                    </a>
                    {item.scooterName ? (
                      <span className="font-medium text-navy">
                        Model: {item.scooterName}
                      </span>
                    ) : null}
                    {item.preferredDate ? (
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Calendar className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
                        {item.preferredDate}
                      </span>
                    ) : null}
                  </div>

                  {item.message ? (
                    <p className="text-sm text-ink-muted">{item.message}</p>
                  ) : null}

                  {item.adminNotes ? (
                    <p className="rounded-xl bg-canvas px-3 py-2 text-xs text-navy">
                      <span className="font-semibold">Admin note:</span>{" "}
                      {item.adminNotes}
                    </p>
                  ) : null}
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => openEditModal(item)}
                  className="shrink-0 self-start"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  Update
                </Button>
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

      <Modal
        isOpen={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={`Update ${editing?.name || "Enquiry"}`}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="edit-enquiry-status"
              className="block text-sm font-medium text-ink"
            >
              Status
            </label>
            <select
              id="edit-enquiry-status"
              value={editStatus}
              onChange={(e) => setEditStatus(e.target.value)}
              className="h-10 w-full rounded-xl border border-border-strong bg-surface px-3 text-sm text-navy focus:border-brand-600 focus:outline-none"
            >
              {ENQUIRY_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {ENQUIRY_STATUS_LABELS[s]}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="edit-enquiry-date"
              className="block text-sm font-medium text-ink"
            >
              Preferred Date
            </label>
            <input
              id="edit-enquiry-date"
              type="date"
              value={editDate}
              onChange={(e) => setEditDate(e.target.value)}
              className="h-10 w-full rounded-xl border border-border-strong bg-surface px-3 text-sm text-navy focus:border-brand-600 focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="edit-enquiry-notes"
              className="block text-sm font-medium text-ink"
            >
              Admin Notes
            </label>
            <textarea
              id="edit-enquiry-notes"
              rows={3}
              maxLength={1000}
              value={editNotes}
              onChange={(e) => setEditNotes(e.target.value)}
              placeholder="Follow-up notes, scheduled time, or call outcome..."
              className="w-full rounded-xl border border-border-strong bg-surface p-3 text-sm text-navy focus:border-brand-600 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-border pt-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => setEditing(null)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              isLoading={updateMutation.isPending}
            >
              Save Update
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
