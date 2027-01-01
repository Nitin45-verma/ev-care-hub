import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  Bike,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Search,
} from "lucide-react";
import { api, getApiErrorMessage } from "../lib/api";
import {
  SCOOTER_AVAILABILITY,
  SCOOTER_AVAILABILITY_LABELS,
  SCOOTER_SORT_OPTIONS,
} from "../lib/scooters";
import {
  VIEWPORT_ONCE,
  getFadeUpVariants,
  getStaggerContainerVariants,
} from "../lib/motion";
import { Button, SkeletonCard } from "../components/ui";
import { ScooterCard } from "../components/scooters/ScooterCard";

export function ScootersPage() {
  const prefersReducedMotion = useReducedMotion();
  const fadeUp = getFadeUpVariants(prefersReducedMotion);
  const staggerContainer = getStaggerContainerVariants(prefersReducedMotion, 0.06);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [brand, setBrand] = useState("");
  const [availability, setAvailability] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["public-scooters", { search, brand, availability, sort, page }],
    queryFn: async () => {
      const params = { page, limit: 12, sort };
      if (search) params.search = search;
      if (brand) params.brand = brand;
      if (availability) params.availability = availability;

      const res = await api.get("/scooters", { params });
      return (
        res.data?.data ?? {
          items: [],
          pagination: { page: 1, limit: 12, total: 0, totalPages: 1 },
        }
      );
    },
    staleTime: 60 * 1000,
    retry: 1,
  });

  const scooters = data?.items ?? [];
  const pagination = data?.pagination ?? {
    page: 1,
    limit: 12,
    total: 0,
    totalPages: 1,
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  const resetFilters = () => {
    setSearchInput("");
    setSearch("");
    setBrand("");
    setAvailability("");
    setSort("newest");
    setPage(1);
  };

  const hasActiveFilters = Boolean(search || brand || availability || sort !== "newest");

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <motion.section
        variants={fadeUp}
        initial="hidden"
        animate="visible"
        className="rounded-2xl bg-navy p-6 text-white shadow-[var(--shadow-overlay)] sm:p-10"
      >
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-accent sm:text-sm">
              <Bike className="h-4 w-4" aria-hidden="true" />
              Electric Two-Wheelers Only
            </span>
            <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-4xl">
              Electric Scooters Showroom
            </h1>
            <p className="max-w-2xl text-sm text-brand-100 sm:text-base">
              Browse electric scooter models available for test rides and showroom enquiries.
            </p>
          </div>

          <form onSubmit={handleSearchSubmit} className="w-full lg:w-96">
            <label htmlFor="scooter-search" className="sr-only">
              Search scooters
            </label>
            <div className="relative flex items-center gap-2">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle"
                  aria-hidden="true"
                />
                <input
                  id="scooter-search"
                  type="search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search model or brand..."
                  className="h-11 w-full rounded-xl border-0 bg-surface pl-10 pr-3 text-sm text-navy placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-accent"
                />
              </div>
              <Button type="submit" variant="accent" size="md" className="!h-11 shrink-0">
                Search
              </Button>
            </div>
          </form>
        </div>
      </motion.section>

      {/* Filter Bar */}
      <section
        aria-label="Filter scooters"
        className="rounded-2xl border border-border bg-surface p-4 shadow-card sm:p-5"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:items-end">
          <div className="space-y-1.5">
            <label
              htmlFor="filter-brand"
              className="block text-xs font-semibold text-navy"
            >
              Brand
            </label>
            <input
              id="filter-brand"
              type="text"
              value={brand}
              onChange={(e) => {
                setBrand(e.target.value);
                setPage(1);
              }}
              placeholder="Filter by brand"
              className="h-10 w-full rounded-xl border border-border-strong bg-canvas px-3 text-sm text-navy placeholder:text-ink-subtle focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="filter-availability"
              className="block text-xs font-semibold text-navy"
            >
              Availability
            </label>
            <select
              id="filter-availability"
              value={availability}
              onChange={(e) => {
                setAvailability(e.target.value);
                setPage(1);
              }}
              className="h-10 w-full rounded-xl border border-border-strong bg-canvas px-3 text-sm text-navy focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
            >
              <option value="">All Status</option>
              {SCOOTER_AVAILABILITY.map((status) => (
                <option key={status} value={status}>
                  {SCOOTER_AVAILABILITY_LABELS[status]}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="filter-sort"
              className="block text-xs font-semibold text-navy"
            >
              Sort by
            </label>
            <select
              id="filter-sort"
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
              className="h-10 w-full rounded-xl border border-border-strong bg-canvas px-3 text-sm text-navy focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
            >
              {SCOOTER_SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-between gap-3 pt-1 lg:justify-end">
            <span className="text-xs font-semibold text-ink-muted tabular-nums">
              {isLoading
                ? "Loading..."
                : `Showing ${scooters.length} of ${pagination.total} ${
                    pagination.total === 1 ? "scooter" : "scooters"
                  }`}
            </span>
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-semibold text-brand-600 underline hover:text-brand-700"
              >
                Reset
              </button>
            ) : null}
          </div>
        </div>
      </section>

      {/* Results Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <SkeletonCard key={idx} />
          ))}
        </div>
      ) : isError ? (
        <div className="space-y-3 rounded-2xl border border-red-200 bg-danger-50 p-8 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-white text-danger-600 shadow-sm">
            <AlertCircle className="h-5 w-5" aria-hidden="true" />
          </div>
          <p className="text-sm text-ink-muted">
            {getApiErrorMessage(error, "Could not load electric scooters.")}
          </p>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Try again
          </Button>
        </div>
      ) : scooters.length === 0 ? (
        <div className="space-y-3 rounded-2xl border border-border bg-surface p-10 text-center shadow-card">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-tint text-brand-600">
            <Bike className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="font-display text-lg font-bold text-navy">
            No scooters found
          </h2>
          <p className="mx-auto max-w-md text-sm text-ink-muted">
            {hasActiveFilters
              ? "No electric scooters match your current filters. Try clearing or adjusting your search."
              : "No scooters are listed in the showroom right now. Check back soon or contact our center."}
          </p>
          {hasActiveFilters ? (
            <Button variant="outline" size="sm" onClick={resetFilters}>
              Reset filters
            </Button>
          ) : null}
        </div>
      ) : (
        <>
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={VIEWPORT_ONCE}
            className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
          >
            {scooters.map((scooter) => (
              <motion.div
                key={scooter.id || scooter._id || scooter.slug}
                variants={fadeUp}
              >
                <ScooterCard scooter={scooter} />
              </motion.div>
            ))}
          </motion.div>

          {pagination.totalPages > 1 ? (
            <div className="flex items-center justify-center gap-3 pt-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                Previous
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
        </>
      )}
    </div>
  );
}
