import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ShoppingBag, Wrench } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { addBuyItemToCart } from "../../lib/cart";
import { formatPaise } from "../../lib/format";
import {
  PART_CATEGORY_LABELS,
  PART_IMAGE_FALLBACK,
  VEHICLE_TYPE_LABELS,
  formatDiscountLabel,
  getPartImageUrl,
  getStockBadgeInfo,
} from "../../lib/parts";
import { Badge, Button, useToast } from "../ui";
import { ReplaceOnCenterDrawer } from "./ReplaceOnCenterDrawer";

export function PartCard({ part }) {
  const { toast } = useToast();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const primaryImage = part?.images?.[0]?.url;
  const imageSrc = getPartImageUrl(primaryImage, "tr=w-600,f-auto,q-80");
  const discountLabel = formatDiscountLabel(part);
  const stockInfo = getStockBadgeInfo(part);
  const hasDiscount = Boolean(part?.discountAmount > 0 && part?.price > part?.finalPrice);
  const compatibilityLabel =
    VEHICLE_TYPE_LABELS[part?.vehicleType] || part?.vehicleType || "EV";
  const categoryLabel =
    PART_CATEGORY_LABELS[part?.category] || part?.category || "Part";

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
    <>
      <article className="flex h-full flex-col overflow-hidden rounded-xl border border-border bg-surface shadow-card transition-shadow hover:shadow-md">
        <Link
          to={`/parts/${part.slug}`}
          className="relative block aspect-[4/3] w-full overflow-hidden bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
        >
          <img
            src={imageSrc}
            alt={part.title}
            loading="lazy"
            onError={(e) => {
              if (e.currentTarget.src !== PART_IMAGE_FALLBACK) {
                e.currentTarget.src = PART_IMAGE_FALLBACK;
              }
            }}
            className="h-full w-full object-cover transition-transform duration-300 hover:scale-[1.02]"
          />
          {discountLabel ? (
            <Badge
              variant="brand"
              className="absolute left-2.5 top-2.5 bg-brand-600 text-white border-brand-600 shadow-sm"
            >
              {discountLabel}
            </Badge>
          ) : null}
        </Link>

        <div className="flex flex-1 flex-col justify-between gap-3 p-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <Badge variant="info">{compatibilityLabel}</Badge>
              <Badge variant={stockInfo.variant}>{stockInfo.label}</Badge>
            </div>

            <div>
              <Link
                to={`/parts/${part.slug}`}
                className="line-clamp-2 text-sm font-semibold text-ink hover:text-brand-700 transition-colors"
              >
                {part.title}
              </Link>
              <p className="mt-1 text-xs text-ink-subtle">
                SKU: {part.sku} · {categoryLabel}
              </p>
            </div>
          </div>

          <div className="space-y-3 border-t border-border pt-3">
            <div>
              <div className="flex flex-wrap items-baseline gap-2">
                <span className="text-lg font-bold text-ink">
                  {formatPaise(part.finalPrice)}
                </span>
                {hasDiscount ? (
                  <span className="text-xs text-ink-subtle line-through">
                    {formatPaise(part.price)}
                  </span>
                ) : null}
              </div>
              <p className="text-xs text-ink-muted">
                + {part.gstPercent ?? 18}% GST ({formatPaise(part.gstAmount ?? 0)})
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                variant="primary"
                size="sm"
                disabled={stockInfo.isOutOfStock}
                onClick={handleBuyClick}
                className="flex-1"
              >
                <ShoppingBag className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Buy
              </Button>

              {part.isReplacementAvailable ? (
                <Button
                  variant="outline"
                  size="sm"
                  disabled={stockInfo.isOutOfStock}
                  onClick={handleReplaceClick}
                  className="flex-1"
                >
                  <Wrench className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Replace on Center
                </Button>
              ) : null}
            </div>
          </div>
        </div>
      </article>

      <ReplaceOnCenterDrawer
        part={part}
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
      />
    </>
  );
}
