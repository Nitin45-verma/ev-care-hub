import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  PackageOpen,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import { api, getApiErrorMessage } from "../lib/api";
import {
  PART_CATEGORIES,
  PART_CATEGORY_LABELS,
  PART_SORT_OPTIONS,
  VEHICLE_GENERATIONS,
  VEHICLE_GENERATION_LABELS,
  VEHICLE_MODEL_LABELS,
  getModelsForGeneration,
  isValidGenerationModel,
} from "../lib/parts";
import { Button, Input, SkeletonCard } from "../components/ui";
import { PartCard } from "../components/parts/PartCard";

const PAGE_LIMIT = 12;

function parsePage(raw) {
  const num = Number.parseInt(raw || "1", 10);
  return Number.isFinite(num) && num >= 1 ? num : 1;
}

export function PartsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const urlSearch = searchParams.get("search") || "";
  const rawGen = searchParams.get("generation") || "";
  const generation = VEHICLE_GENERATIONS.includes(rawGen) ? rawGen : "";
  const rawModel = searchParams.get("model") || "";
  const model =
    generation && isValidGenerationModel(generation, rawModel) ? rawModel : "";
  const availableModels = generation ? getModelsForGeneration(generation) : [];
  const category = PART_CATEGORIES.includes(searchParams.get("category"))
    ? searchParams.get("category")
    : "";
  const sort = PART_SORT_OPTIONS.some((o) => o.value === searchParams.get("sort"))
    ? searchParams.get("sort")
    : "newest";
  const page = parsePage(searchParams.get("page"));

  const [searchInput, setSearchInput] = useState(urlSearch);

  useEffect(() => {
    setSearchInput(urlSearch);
  }, [urlSearch]);

  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === urlSearch) {
      return;
    }

    const timer = setTimeout(() => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (trimmed) {
            next.set("search", trimmed);
          } else {
            next.delete("search");
          }
          next.delete("page");
          return next;
        },
        { replace: true }
      );
    }, 350);

    return () => clearTimeout(timer);
  }, [searchInput, urlSearch, setSearchParams]);

  const updateFilter = (key, value) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value) {
        next.set(key, value);
      } else {
        next.delete(key);
      }
      next.delete("page");
      return next;
    });
  };

  const updatePage = (nextPage) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (nextPage <= 1) {
        next.delete("page");
      } else {
        next.set("page", String(nextPage));
      }
      return next;
    });
  };

  const clearAllFilters = () => {
    setSearchInput("");
    setSearchParams({});
  };

  const updateGeneration = (nextGen) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (nextGen) {
        next.set("generation", nextGen);
      } else {
        next.delete("generation");
      }
      next.delete("model");
      next.delete("page");
      return next;
    });
  };

  const hasActiveFilters = Boolean(
    urlSearch || generation || model || category || sort !== "newest"
  );

  const {
    data,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: [
      "parts",
      {
        search: urlSearch,
        generation,
        model,
        category,
        sort,
        page,
        limit: PAGE_LIMIT,
      },
    ],
    queryFn: async () => {
      const params = {
        page,
        limit: PAGE_LIMIT,
        sort,
      };
      if (urlSearch) params.search = urlSearch;
      if (generation) params.generation = generation;
      if (model) params.model = model;
      if (category) params.category = category;

      const res = await api.get("/parts", { params });
      return res.data?.data ?? { items: [], pagination: { page: 1, total: 0, totalPages: 0 } };
    },
    placeholderData: keepPreviousData,
    staleTime: 30 * 1000,
  });

  const items = data?.items ?? [];
  const pagination = data?.pagination ?? {
    page: 1,
    limit: PAGE_LIMIT,
    total: 0,
    totalPages: 0,
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Spare Parts Store
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Browse EV spare parts for electric scooters. Buy standalone or schedule Replace on Center.
          </p>
        </div>
        {!isLoading && !isError ? (
          <p className="text-xs font-medium text-ink-subtle shrink-0">
            {pagination.total} {pagination.total === 1 ? "part" : "parts"} found
            {isFetching ? " · Updating..." : ""}
          </p>
        ) : null}
      </div>

      <section
        aria-label="Filter parts"
        className="rounded-xl border border-border bg-surface p-4 shadow-card space-y-3"
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Input
            label="Search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search title, SKU, or category..."
            leftSlot={<Search className="h-4 w-4" aria-hidden="true" />}
            rightSlot={
              searchInput ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput("");
                    updateFilter("search", "");
                  }}
                  aria-label="Clear search"
                  className="rounded p-0.5 text-ink-subtle hover:bg-surface-muted hover:text-ink cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              ) : null
            }
          />

          <div>
            <label
              htmlFor="filter-generation"
              className="mb-1.5 block text-sm font-medium text-ink"
            >
              Generation
            </label>
            <select
              id="filter-generation"
              value={generation}
              onChange={(e) => updateGeneration(e.target.value)}
              className="h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm text-ink focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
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
              htmlFor="filter-model"
              className="mb-1.5 block text-sm font-medium text-ink"
            >
              Model
            </label>
            <select
              id="filter-model"
              value={model}
              disabled={!generation}
              onChange={(e) => updateFilter("model", e.target.value)}
              className="h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm text-ink disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-ink-subtle focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
            >
              <option value="">
                {generation ? "All models in generation" : "Select generation first"}
              </option>
              {availableModels.map((modelKey) => (
                <option key={modelKey} value={modelKey}>
                  {VEHICLE_MODEL_LABELS[modelKey]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-category"
              className="mb-1.5 block text-sm font-medium text-ink"
            >
              Category
            </label>
            <select
              id="filter-category"
              value={category}
              onChange={(e) => updateFilter("category", e.target.value)}
              className="h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm text-ink focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
            >
              <option value="">All categories</option>
              {PART_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {PART_CATEGORY_LABELS[cat]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-sort"
              className="mb-1.5 block text-sm font-medium text-ink"
            >
              Sort by
            </label>
            <select
              id="filter-sort"
              value={sort}
              onChange={(e) =>
                updateFilter("sort", e.target.value === "newest" ? "" : e.target.value)
              }
              className="h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm text-ink focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
            >
              {PART_SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {hasActiveFilters ? (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
            <p className="text-xs text-ink-muted">
              {generation
                ? "Showing matching and Universal parts."
                : "Active filters applied."}
            </p>
            <Button variant="ghost" size="sm" onClick={clearAllFilters}>
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Clear filters
            </Button>
          </div>
        ) : null}
      </section>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <SkeletonCard key={index} />
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-xl border border-red-200 bg-danger-50 p-6 text-center space-y-3">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-white text-danger-600 shadow-sm">
            <AlertCircle className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-ink">
              Unable to load parts
            </h2>
            <p className="text-sm text-ink-muted">
              {getApiErrorMessage(error)}
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Try again
          </Button>
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-border bg-surface p-8 text-center shadow-card space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-surface-muted text-ink-muted">
            <PackageOpen className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-ink">
              {hasActiveFilters ? "No matching parts found" : "No spare parts listed yet"}
            </h2>
            <p className="text-sm text-ink-muted">
              {hasActiveFilters
                ? "Try adjusting your search query or clearing your active filters."
                : "Spare parts inventory is being updated. Check back soon or visit our service center."}
            </p>
          </div>
          {hasActiveFilters ? (
            <Button variant="primary" size="sm" onClick={clearAllFilters}>
              Clear all filters
            </Button>
          ) : null}
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((part) => (
              <PartCard key={part.id || part._id || part.slug} part={part} />
            ))}
          </div>

          {pagination.totalPages > 1 ? (
            <nav
              aria-label="Parts pagination"
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3 shadow-card"
            >
              <Button
                variant="outline"
                size="sm"
                disabled={pagination.page <= 1 || isFetching}
                onClick={() => updatePage(pagination.page - 1)}
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                Previous
              </Button>

              <span className="text-xs font-medium text-ink-muted sm:text-sm">
                Page {pagination.page} of {pagination.totalPages}
              </span>

              <Button
                variant="outline"
                size="sm"
                disabled={pagination.page >= pagination.totalPages || isFetching}
                onClick={() => updatePage(pagination.page + 1)}
              >
                Next
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </nav>
          ) : null}
        </>
      )}
    </div>
  );
}
