import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ChevronLeft,
  ChevronRight,
  Package,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from "lucide-react";
import { api, getApiErrorMessage } from "../lib/api";
import { formatPaise } from "../lib/format";
import {
  PART_CATEGORIES,
  PART_CATEGORY_LABELS,
  UNIVERSAL_COMPATIBILITY,
  VEHICLE_GENERATIONS,
  VEHICLE_GENERATION_LABELS,
  getPartImageUrl,
  groupCompatibilityByGeneration,
} from "../lib/parts";
import { Badge, Button, Input, Modal, Skeleton, useToast } from "../components/ui";
import { PartFormModal } from "../components/admin/PartFormModal";

export function AdminPartsPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [compatFilter, setCompatFilter] = useState("");
  const [isActiveFilter, setIsActiveFilter] = useState("");
  const [page, setPage] = useState(1);

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingPart, setEditingPart] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: [
      "admin-parts",
      { search, category, compatFilter, isActiveFilter, page },
    ],
    queryFn: async () => {
      const params = { page, limit: 10, sort: "newest" };
      if (search) params.search = search;
      if (category) params.category = category;
      if (compatFilter === "NEEDS_COMPATIBILITY") {
        params.needsCompatibility = "true";
      } else if (compatFilter === UNIVERSAL_COMPATIBILITY) {
        params.compatibility = UNIVERSAL_COMPATIBILITY;
      } else if (compatFilter) {
        params.generation = compatFilter;
      }
      if (isActiveFilter) params.isActive = isActiveFilter;

      const res = await api.get("/admin/parts", { params });
      return res.data?.data ?? { items: [], pagination: { page: 1, totalPages: 1, total: 0 } };
    },
  });

  const softDeleteMutation = useMutation({
    mutationFn: async (partId) => {
      await api.delete(`/admin/parts/${partId}`);
    },
    onSuccess: () => {
      toast({
        title: "Part deactivated",
        description: "The part is hidden from the public storefront.",
        variant: "info",
      });
      setDeleteTarget(null);
      queryClient.invalidateQueries({ queryKey: ["admin-parts"] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
    },
    onError: (err) => {
      toast({
        title: "Delete failed",
        description: getApiErrorMessage(err, "Could not deactivate part."),
        variant: "danger",
      });
    },
  });

  const restoreMutation = useMutation({
    mutationFn: async (partId) => {
      await api.patch(`/admin/parts/${partId}`, { isActive: true });
    },
    onSuccess: () => {
      toast({
        title: "Part restored",
        description: "The part is now active again.",
        variant: "success",
      });
      queryClient.invalidateQueries({ queryKey: ["admin-parts"] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
    },
    onError: (err) => {
      toast({
        title: "Restore failed",
        description: getApiErrorMessage(err, "Could not restore part."),
        variant: "danger",
      });
    },
  });

  const parts = data?.items ?? [];
  const pagination = data?.pagination ?? { page: 1, totalPages: 1, total: 0 };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  const resetFilters = () => {
    setSearchInput("");
    setSearch("");
    setCategory("");
    setCompatFilter("");
    setIsActiveFilter("");
    setPage(1);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink">Parts Inventory</h1>
          <p className="text-sm text-ink-muted">
            Manage spare parts, pricing, discounts, stock, and center labor
          </p>
        </div>
        <Button
          variant="primary"
          size="sm"
          onClick={() => {
            setEditingPart(null);
            setFormModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Part
        </Button>
      </div>

      {/* Filters & Search */}
      <div className="rounded-xl border border-border bg-surface p-3.5 sm:p-4 shadow-card space-y-3">
        <form onSubmit={handleSearchSubmit} className="flex flex-wrap gap-2">
          <div className="min-w-[200px] flex-1">
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by title, SKU, or category..."
              leftSlot={<Search className="h-4 w-4" aria-hidden="true" />}
              aria-label="Search parts"
            />
          </div>
          <Button type="submit" variant="secondary" size="md">
            Search
          </Button>
        </form>

        <div className="grid gap-2.5 sm:grid-cols-3">
          <select
            aria-label="Filter by category"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            className="h-9 w-full rounded-lg border border-border-strong bg-surface px-2.5 text-xs font-medium text-ink focus:border-brand-600 focus:outline-none"
          >
            <option value="">All Categories</option>
            {PART_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {PART_CATEGORY_LABELS[cat]}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by compatibility"
            value={compatFilter}
            onChange={(e) => {
              setCompatFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 w-full rounded-lg border border-border-strong bg-surface px-2.5 text-xs font-medium text-ink focus:border-brand-600 focus:outline-none"
          >
            <option value="">All Compatibility</option>
            <option value="NEEDS_COMPATIBILITY">Needs compatibility</option>
            <option value={UNIVERSAL_COMPATIBILITY}>Universal</option>
            {VEHICLE_GENERATIONS.map((gen) => (
              <option key={gen} value={gen}>
                {VEHICLE_GENERATION_LABELS[gen]}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by active status"
            value={isActiveFilter}
            onChange={(e) => {
              setIsActiveFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 w-full rounded-lg border border-border-strong bg-surface px-2.5 text-xs font-medium text-ink focus:border-brand-600 focus:outline-none"
          >
            <option value="">All Statuses</option>
            <option value="true">Active Only</option>
            <option value="false">Inactive (Soft-Deleted)</option>
          </select>
        </div>
      </div>

      {/* Error state */}
      {isError ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-danger-50 p-4 text-sm text-danger-700"
        >
          <span>{getApiErrorMessage(error, "Failed to load parts.")}</span>
          <Button variant="secondary" size="sm" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      ) : null}

      {/* Table / Empty / Loading */}
      {isLoading ? (
        <div className="space-y-3 rounded-xl border border-border bg-surface p-4 shadow-card">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      ) : parts.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-surface p-8 text-center space-y-3">
          <Package
            className="mx-auto h-8 w-8 text-ink-subtle"
            aria-hidden="true"
          />
          <div className="space-y-1">
            <p className="text-sm font-semibold text-ink">No parts found</p>
            <p className="text-xs text-ink-muted">
              Try adjusting your search or filters, or add a new spare part.
            </p>
          </div>
          <div className="flex justify-center gap-2">
            <Button variant="secondary" size="sm" onClick={resetFilters}>
              Reset Filters
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setEditingPart(null);
                setFormModalOpen(true);
              }}
            >
              Add Part
            </Button>
          </div>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-card">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-surface-muted/60 text-xs text-ink-subtle">
                  <th className="py-3 pl-4 pr-3 font-semibold">Part</th>
                  <th className="py-3 px-3 font-semibold">Vehicle &amp; Cat</th>
                  <th className="py-3 px-3 font-semibold">Price / Labor</th>
                  <th className="py-3 px-3 font-semibold">Stock</th>
                  <th className="py-3 px-3 font-semibold">Status</th>
                  <th className="py-3 pl-3 pr-4 text-right font-semibold">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {parts.map((part) => (
                  <tr key={part.id} className="hover:bg-surface-muted/30">
                    <td className="py-3 pl-4 pr-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={getPartImageUrl(
                            part.images?.[0]?.url,
                            "tr=w-120,f-auto,q-80"
                          )}
                          alt={part.title}
                          className="h-10 w-10 shrink-0 rounded-lg border border-border object-cover"
                        />
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-ink max-w-[200px]">
                            {part.title}
                          </p>
                          <p className="text-xs font-mono text-ink-muted">
                            {part.sku}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-3 text-xs space-y-1">
                      {(() => {
                        const compat = groupCompatibilityByGeneration(
                          part.compatibility
                        );
                        if (compat.isEmpty || part.needsCompatibility) {
                          return (
                            <Badge variant="warning">Needs compatibility</Badge>
                          );
                        }
                        if (compat.isUniversal) {
                          return <Badge variant="info">Universal</Badge>;
                        }
                        return (
                          <div className="space-y-0.5">
                            {compat.groups.map((g) => (
                              <p key={g.generation} className="font-medium text-ink">
                                {g.label}: {g.models.map((m) => m.label).join(", ")}
                              </p>
                            ))}
                          </div>
                        );
                      })()}
                      <p className="text-ink-muted">
                        {PART_CATEGORY_LABELS[part.category] || part.category}
                      </p>
                    </td>

                    <td className="py-3 px-3 text-xs">
                      <p className="font-semibold text-ink">
                        {formatPaise(part.finalPrice)}
                        {part.discountAmount > 0 ? (
                          <span className="ml-1.5 font-normal text-ink-subtle line-through">
                            {formatPaise(part.price)}
                          </span>
                        ) : null}
                      </p>
                      <p className="text-ink-muted">
                        Labor: {formatPaise(part.laborCharge || 0)}
                      </p>
                    </td>

                    <td className="py-3 px-3 text-xs">
                      <div className="flex flex-col items-start gap-1">
                        <span className="font-medium text-ink">
                          {part.availableStock} / {part.quantity}
                        </span>
                        {part.isOutOfStock ? (
                          <Badge variant="danger">Out of stock</Badge>
                        ) : part.isLowStock ? (
                          <Badge variant="warning">Low stock</Badge>
                        ) : null}
                      </div>
                    </td>

                    <td className="py-3 px-3">
                      <Badge variant={part.isActive ? "success" : "neutral"}>
                        {part.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </td>

                    <td className="py-3 pl-3 pr-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label={`Edit ${part.title}`}
                          onClick={() => {
                            setEditingPart(part);
                            setFormModalOpen(true);
                          }}
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit
                        </Button>
                        {part.isActive ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label={`Soft delete ${part.title}`}
                            onClick={() => setDeleteTarget(part)}
                            className="text-danger-600 hover:bg-danger-50 hover:text-danger-700"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Delete
                          </Button>
                        ) : (
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={restoreMutation.isPending}
                            onClick={() => restoreMutation.mutate(part.id)}
                          >
                            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                            Restore
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-3 text-xs text-ink-muted">
            <span>
              Page {pagination.page} of {pagination.totalPages} ({pagination.total}{" "}
              parts)
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={pagination.page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Prev
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Modal */}
      <PartFormModal
        isOpen={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        part={editingPart}
        onSaved={() => {
          queryClient.invalidateQueries({ queryKey: ["admin-parts"] });
          queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
        }}
      />

      {/* Soft Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() =>
          !softDeleteMutation.isPending && setDeleteTarget(null)
        }
        title="Deactivate this part?"
        description={
          deleteTarget ? `${deleteTarget.title} (${deleteTarget.sku})` : ""
        }
        size="sm"
      >
        <p className="text-sm text-ink-muted">
          This performs a soft delete: the part is hidden from the public catalog while preserving past order records. You can restore it anytime.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setDeleteTarget(null)}
            disabled={softDeleteMutation.isPending}
          >
            Cancel
          </Button>
          <Button
            variant="danger"
            size="sm"
            isLoading={softDeleteMutation.isPending}
            onClick={() => softDeleteMutation.mutate(deleteTarget.id)}
          >
            Confirm Delete
          </Button>
        </div>
      </Modal>
    </div>
  );
}
