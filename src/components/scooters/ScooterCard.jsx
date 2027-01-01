import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { formatPaise } from "../../lib/format";
import { getCardLiftMotion } from "../../lib/motion";
import {
  SCOOTER_AVAILABILITY_LABELS,
  SCOOTER_AVAILABILITY_VARIANTS,
  SCOOTER_IMAGE_FALLBACK,
  getScooterImageUrl,
} from "../../lib/scooters";
import { Badge, Button } from "../ui";

export function ScooterCard({ scooter }) {
  const prefersReducedMotion = useReducedMotion();
  const primaryImage = scooter?.images?.[0]?.url;
  const imageSrc = getScooterImageUrl(primaryImage, "tr=w-800,f-auto,q-80");
  const availLabel =
    SCOOTER_AVAILABILITY_LABELS[scooter?.availability] || "In Stock";
  const availVariant =
    SCOOTER_AVAILABILITY_VARIANTS[scooter?.availability] || "success";

  return (
    <motion.article
      {...getCardLiftMotion(prefersReducedMotion)}
      className="group flex h-full flex-col justify-between gap-5 rounded-2xl border border-border bg-surface p-5 shadow-card transition-shadow duration-200 hover:shadow-[var(--shadow-card-hover)] sm:p-6"
    >
      <div className="flex flex-col gap-4">
        <Link
          to={`/scooters/${scooter.slug}`}
          className="relative block aspect-[4/3] w-full overflow-hidden rounded-xl border border-border bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
        >
          <img
            src={imageSrc}
            alt={scooter.name}
            loading="lazy"
            onError={(e) => {
              if (e.currentTarget.src !== SCOOTER_IMAGE_FALLBACK) {
                e.currentTarget.src = SCOOTER_IMAGE_FALLBACK;
              }
            }}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
          <Badge
            variant={availVariant}
            className="absolute left-3 top-3 shadow-sm"
          >
            {availLabel}
          </Badge>
        </Link>

        <header className="flex flex-col gap-1">
          <span className="text-xs font-semibold uppercase tracking-wide text-brand-600">
            {scooter.brand}
          </span>
          <Link
            to={`/scooters/${scooter.slug}`}
            className="font-display text-lg font-bold text-navy transition-colors hover:text-brand-600"
          >
            {scooter.name}
          </Link>
        </header>

        <dl className="grid grid-cols-3 gap-2 border-y border-border py-3">
          <div className="flex flex-col gap-0.5">
            <dt className="text-xs text-ink-muted">Range</dt>
            <dd className="text-sm font-semibold text-navy tabular-nums">
              {scooter.rangeKm} km
            </dd>
          </div>
          <div className="flex flex-col gap-0.5">
            <dt className="text-xs text-ink-muted">Top Speed</dt>
            <dd className="text-sm font-semibold text-navy tabular-nums">
              {scooter.topSpeed} km/h
            </dd>
          </div>
          <div className="flex flex-col gap-0.5">
            <dt className="text-xs text-ink-muted">Charging</dt>
            <dd className="text-sm font-semibold text-navy tabular-nums">
              {scooter.chargingHours} hrs
            </dd>
          </div>
        </dl>
      </div>

      <footer className="flex items-center justify-between gap-3">
        <div className="flex flex-col">
          <span className="text-xs text-ink-muted">Price</span>
          <span className="font-display text-lg font-bold text-navy tabular-nums">
            {formatPaise(scooter.price)}
          </span>
        </div>
        <Link to={`/scooters/${scooter.slug}`}>
          <Button variant="primary" size="md">
            View Details
          </Button>
        </Link>
      </footer>
    </motion.article>
  );
}
