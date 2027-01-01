import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowLeft,
  RotateCcw,
  ShoppingBag,
  Wrench,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { api, getApiErrorMessage } from "../lib/api";
import { addBuyItemToCart } from "../lib/cart";
import { formatPaise } from "../lib/format";
import {
  PART_CATEGORY_LABELS,
  PART_IMAGE_FALLBACK,
  formatDiscountLabel,
  getPartImageUrl,
  getStockBadgeInfo,
  groupCompatibilityByGeneration,
} from "../lib/parts";
import { Badge, Button, Skeleton, useToast } from "../components/ui";
import { ReplaceOnCenterDrawer } from "../components/parts/ReplaceOnCenterDrawer";

export function PartDetailPage() {
  const { slug } = useParams();
  const { toast } = useToast();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    setSelectedImageIndex(0);
  }, [slug]);

  const {
    data: part,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["part-detail", slug],
    queryFn: async () => {
      const res = await api.get(`/parts/${slug}`);
      return res.data?.data?.part ?? null;
    },
    enabled: Boolean(slug),
    retry: (failureCount, err) => {
      if (err?.response?.status === 404) return false;
      return failureCount < 1;
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-5 w-36" />
        <div className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="aspect-[4/3] w-full rounded-2xl" />
          <div className="space-y-4">
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-24 w-full rounded-xl" />
            <Skeleton className="h-11 w-full rounded-lg" />
          </div>
        </div>
      </div>
    );
  }

  if (isError || !part) {
    const isNotFound = error?.response?.status === 404 || !part;
    return (
      <div className="space-y-4">
        <Link
          to="/parts"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-brand-700"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Parts Store
        </Link>

        <div className="rounded-xl border border-red-200 bg-danger-50 p-6 text-center space-y-3">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-white text-danger-600 shadow-sm">
            <AlertCircle className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h1 className="text-lg font-semibold text-ink">
              {isNotFound ? "Part not found" : "Unable to load part details"}
            </h1>
            <p className="text-sm text-ink-muted">
              {isNotFound
                ? "This part may have been removed or is currently unavailable."
                : getApiErrorMessage(error)}
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <Link to="/parts">
              <Button variant="primary" size="sm">
                Browse Parts Store
              </Button>
            </Link>
            {!isNotFound ? (
              <Button variant="outline" size="sm" onClick={() => refetch()}>
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Try again
              </Button>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  const images = Array.isArray(part.images) && part.images.length > 0 ? part.images : [];
  const activeImage = images[selectedImageIndex]?.url || images[0]?.url;
  const mainImageSrc = getPartImageUrl(activeImage, "tr=w-800,f-auto,q-80");

  const discountLabel = formatDiscountLabel(part);
  const stockInfo = getStockBadgeInfo(part);
  const hasDiscount = Boolean(part.discountAmount > 0 && part.price > part.finalPrice);
  const compat = groupCompatibilityByGeneration(part.compatibility);
  const categoryLabel = PART_CATEGORY_LABELS[part.category] || part.category;

  const handleBuyClick = () => {
    addBuyItemToCart(part, 1);
    toast({
      title: "Added to cart",
      description: `${part.title} (Buy) added to your cart.`,
      variant: "success",
    });
  };

  const handleReplaceClick = () => {
    if (!isAuthenticated) {
      toast({
        title: "Sign in required",
        description: "Please sign in to schedule Replace on Center.",
        variant: "info",
      });
      navigate("/login", { state: { from: location } });
      return;
    }
    setDrawerOpen(true);
  };

  return (
    <div className="space-y-6">
      <Link
        to="/parts"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-brand-700 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Parts Store
      </Link>

      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        <div className="space-y-3">
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-border bg-surface shadow-card">
            <img
              src={mainImageSrc}
              alt={part.title}
              onError={(e) => {
                if (e.currentTarget.src !== PART_IMAGE_FALLBACK) {
                  e.currentTarget.src = PART_IMAGE_FALLBACK;
                }
              }}
              className="h-full w-full object-cover"
            />
            {discountLabel ? (
              <Badge
                variant="brand"
                className="absolute left-3 top-3 bg-brand-600 text-white border-brand-600 shadow-sm"
              >
                {discountLabel}
              </Badge>
            ) : null}
          </div>

          {images.length > 1 ? (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {images.map((img, idx) => {
                const thumbSrc = getPartImageUrl(img.url, "tr=w-200,f-auto,q-80");
                const isSelected = idx === selectedImageIndex;
                return (
                  <button
                    key={img.fileId || img.url || idx}
                    type="button"
                    onClick={() => setSelectedImageIndex(idx)}
                    aria-label={`View image ${idx + 1}`}
                    className={[
                      "h-16 w-20 shrink-0 overflow-hidden rounded-lg border-2 bg-surface cursor-pointer transition-colors",
                      isSelected ? "border-brand-600" : "border-border hover:border-border-strong",
                    ].join(" ")}
                  >
                    <img
                      src={thumbSrc}
                      alt={`${part.title} thumbnail ${idx + 1}`}
                      onError={(e) => {
                        if (e.currentTarget.src !== PART_IMAGE_FALLBACK) {
                          e.currentTarget.src = PART_IMAGE_FALLBACK;
                        }
                      }}
                      className="h-full w-full object-cover"
                    />
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5 shadow-card space-y-5 sm:p-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="neutral">{categoryLabel}</Badge>
              <Badge variant={stockInfo.variant}>{stockInfo.label}</Badge>
            </div>

            <div className="rounded-xl border border-border bg-canvas/60 p-3 space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-subtle">
                Compatibility
              </p>
              {compat.isUniversal ? (
                <Badge variant="info">Universal (all models)</Badge>
              ) : compat.isEmpty ? (
                <p className="text-xs text-ink-muted">
                  Compatibility not specified yet.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {compat.groups.map((group) => (
                    <div
                      key={group.generation}
                      className="flex flex-wrap items-center gap-1.5 text-xs"
                    >
                      <span className="font-semibold text-navy min-w-[48px]">
                        {group.label}:
                      </span>
                      {group.models.map((m) => (
                        <Badge key={m.key} variant="info">
                          {m.label}
                        </Badge>
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">
              {part.title}
            </h1>
            <p className="text-xs font-medium text-ink-subtle">
              SKU: {part.sku}
            </p>
          </div>

          <div className="rounded-xl border border-border bg-canvas p-4 space-y-2">
            <div className="flex flex-wrap items-baseline gap-2.5">
              <span className="text-2xl font-bold text-ink">
                {formatPaise(part.finalPrice)}
              </span>
              {hasDiscount ? (
                <>
                  <span className="text-sm text-ink-subtle line-through">
                    {formatPaise(part.price)}
                  </span>
                  <Badge variant="brand">{discountLabel}</Badge>
                </>
              ) : null}
            </div>

            <p className="text-xs text-ink-muted">
              Exclusive of {part.gstPercent ?? 18}% GST ({formatPaise(part.gstAmount ?? 0)} on part)
            </p>

            {part.isReplacementAvailable ? (
              <p className="text-xs text-ink-muted">
                Center installation labor:{" "}
                <span className="font-semibold text-ink">
                  {part.laborCharge > 0 ? formatPaise(part.laborCharge) : "Included"}
                </span>{" "}
                (+ {part.gstPercent ?? 18}% GST)
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <h2 className="text-sm font-semibold text-ink">Description</h2>
            <p className="whitespace-pre-line text-sm leading-relaxed text-ink-muted">
              {part.description}
            </p>
          </div>

          <div className="flex flex-col gap-2.5 pt-1 sm:flex-row">
            <Button
              variant="primary"
              size="lg"
              disabled={stockInfo.isOutOfStock}
              onClick={handleBuyClick}
              className="flex-1"
            >
              <ShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />
              Buy
            </Button>

            {part.isReplacementAvailable ? (
              <Button
                variant="outline"
                size="lg"
                disabled={stockInfo.isOutOfStock}
                onClick={handleReplaceClick}
                className="flex-1"
              >
                <Wrench className="h-4 w-4 shrink-0" aria-hidden="true" />
                Replace on Center
              </Button>
            ) : null}
          </div>
        </div>
      </div>

      <ReplaceOnCenterDrawer
        part={part}
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
      />
    </div>
  );
}
