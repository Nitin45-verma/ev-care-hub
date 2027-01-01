import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { motion, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  Bike,
  CalendarClock,
  CheckCircle2,
  Clock,
  Instagram,
  MapPin,
  MessageCircle,
  Navigation,
  Package,
  Phone,
  RotateCcw,
  Wrench,
  Zap,
} from "lucide-react";
import { api, getApiErrorMessage } from "../lib/api";
import { PART_IMAGE_FALLBACK, getPartImageUrl } from "../lib/parts";
import {
  BRAND_NAME,
  buildMapsEmbedUrl,
  buildMapsUrl,
  formatFullAddress,
  formatIndianPhone,
  formatTime12h,
  getAllShopPhones,
  toTelHref,
  toWhatsAppHref,
} from "../lib/shop";
import {
  VIEWPORT_ONCE,
  getCardLiftMotion,
  getFadeUpVariants,
  getStaggerContainerVariants,
} from "../lib/motion";
import { Badge, Button, Skeleton, SkeletonCard, useToast } from "../components/ui";
import { PartCard } from "../components/parts/PartCard";
import { ScooterCard } from "../components/scooters/ScooterCard";
import { WhatsAppEnquiryForm } from "../components/enquiry/WhatsAppEnquiryForm";

const QUICK_ACTIONS = [
  {
    to: "/scooters",
    title: "Buy a Scooter",
    description: "Compare city and long-range electric two-wheelers ready for test rides.",
    icon: Bike,
    iconWrapClass: "bg-surface-tint text-brand-600",
    hoverBorderClass: "hover:border-brand-600",
  },
  {
    to: "/appointments",
    title: "Book Service",
    description: "Diagnostics, brake tuning, and battery health checks at our service bay.",
    icon: Wrench,
    iconWrapClass: "bg-accent-50 text-accent",
    hoverBorderClass: "hover:border-accent",
  },
  {
    to: "/parts",
    title: "Shop Parts",
    description: "Brake pads, chargers, controllers, and components with center fitting.",
    icon: Package,
    iconWrapClass: "bg-surface-tint text-brand-600",
    hoverBorderClass: "hover:border-brand-600",
  },
];

const SERVICE_STEPS = [
  {
    step: "Step 1",
    title: "Book Your Bay",
    description:
      "Select your scooter service and pick a convenient drop-off slot at our service center.",
    icon: CalendarClock,
    iconWrapClass: "bg-surface-tint text-brand-600",
  },
  {
    step: "Step 2",
    title: "EV Diagnostics & Quote",
    description:
      "Our technicians test battery health, controller output, and brakes before sharing a clear cost estimate.",
    icon: Wrench,
    iconWrapClass: "bg-accent-50 text-accent",
  },
  {
    step: "Step 3",
    title: "Repair & Road-Ready Pickup",
    description:
      "We fit compatible parts, run a final road-safety check, and update your booking when ready for pickup.",
    icon: CheckCircle2,
    iconWrapClass: "bg-surface-tint text-brand-600",
  },
];

function BannerCard({ banner, prefersReducedMotion }) {
  const imageSrc = getPartImageUrl(banner.imageUrl, "tr=w-1200,f-auto,q-80");
  const isInternalHref =
    typeof banner.href === "string" && banner.href.startsWith("/");

  const content = (
    <motion.div
      {...getCardLiftMotion(prefersReducedMotion)}
      className="group relative overflow-hidden rounded-2xl border border-border bg-surface shadow-card transition-shadow duration-200 hover:shadow-[var(--shadow-card-hover)]"
    >
      <div className="relative aspect-[16/7] w-full overflow-hidden bg-surface-muted sm:aspect-[16/6]">
        <img
          src={imageSrc}
          alt={banner.title || "Service center promotion"}
          loading="lazy"
          onError={(e) => {
            if (e.currentTarget.src !== PART_IMAGE_FALLBACK) {
              e.currentTarget.src = PART_IMAGE_FALLBACK;
            }
          }}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-navy/85 via-navy/35 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-5 text-white sm:p-6">
          <h3 className="font-display text-base font-bold sm:text-xl">
            {banner.title}
          </h3>
          {banner.subtitle ? (
            <p className="mt-1 line-clamp-2 text-xs text-white/85 sm:text-sm">
              {banner.subtitle}
            </p>
          ) : null}
        </div>
      </div>
    </motion.div>
  );

  if (banner.href) {
    if (isInternalHref) {
      return (
        <Link to={banner.href} className="block">
          {content}
        </Link>
      );
    }
    return (
      <a
        href={banner.href}
        target="_blank"
        rel="noopener noreferrer"
        className="block"
      >
        {content}
      </a>
    );
  }

  return content;
}

export function HomePage() {
  const prefersReducedMotion = useReducedMotion();
  const location = useLocation();
  const { toast } = useToast();

  const fadeUp = getFadeUpVariants(prefersReducedMotion);
  const staggerContainer = getStaggerContainerVariants(prefersReducedMotion, 0.08);
  const cardLift = getCardLiftMotion(prefersReducedMotion);

  useEffect(() => {
    if (location.state?.accessDenied) {
      toast({
        title: "Admin access required",
        description: "You do not have permission to view the admin area.",
        variant: "warning",
      });
    }
  }, [location.state, toast]);

  useEffect(() => {
    if (location.hash === "#visit-us") {
      const el = document.getElementById("visit-us");
      if (el) {
        el.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth" });
      }
    }
  }, [location.hash, prefersReducedMotion]);

  const {
    data: settings,
    isLoading: isSettingsLoading,
    isError: isSettingsError,
    refetch: refetchSettings,
  } = useQuery({
    queryKey: ["public-settings"],
    queryFn: async () => {
      const res = await api.get("/settings");
      return res.data?.data?.settings ?? null;
    },
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  const {
    data: featuredScooters = [],
    isLoading: isScootersLoading,
    isError: isScootersError,
    error: scootersError,
    refetch: refetchScooters,
  } = useQuery({
    queryKey: ["home-featured-scooters"],
    queryFn: async () => {
      const res = await api.get("/scooters", {
        params: { limit: 3, sort: "newest" },
      });
      return res.data?.data?.items ?? [];
    },
    staleTime: 60 * 1000,
    retry: 1,
  });

  const {
    data: discountedParts = [],
    isLoading: isPartsLoading,
    isError: isPartsError,
    error: partsError,
    refetch: refetchParts,
  } = useQuery({
    queryKey: ["home-discounted-parts"],
    queryFn: async () => {
      const res = await api.get("/parts", {
        params: { limit: 12, sort: "newest" },
      });
      const items = res.data?.data?.items ?? [];
      return items.filter((part) => part.discountAmount > 0).slice(0, 3);
    },
    staleTime: 60 * 1000,
    retry: 1,
  });

  const banners = Array.isArray(settings?.banners) ? settings.banners : [];
  const announcements = Array.isArray(settings?.announcements)
    ? settings.announcements
    : [];
  const centerName = settings?.centerName || BRAND_NAME;
  const primaryPhone = settings?.phone || "";
  const shopAddress = formatFullAddress(settings?.address);
  const cityLabel = settings?.address?.city || "";
  const operatingDays = settings?.operatingHours?.days || "";
  const openTime = formatTime12h(settings?.operatingHours?.open || "");
  const closeTime = formatTime12h(settings?.operatingHours?.close || "");
  const hasOperatingHours = Boolean(operatingDays && openTime && closeTime);
  const mapsHref = buildMapsUrl(settings);
  const mapsEmbedSrc = buildMapsEmbedUrl(settings);
  const phones = getAllShopPhones(settings);
  const instagram = settings?.instagram || "";
  const whatsappHref = toWhatsAppHref(primaryPhone);

  return (
    <div className="space-y-12 sm:space-y-16">
      {announcements.length > 0 ? (
        <section aria-label="Center announcements" className="space-y-2.5">
          {announcements.map((ann, idx) => (
            <div
              key={ann.id || idx}
              className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-brand-200 bg-brand-50 px-4 py-3 text-sm text-navy shadow-card"
            >
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="brand">Announcement</Badge>
                <span className="font-semibold">{ann.title}</span>
                {ann.message ? (
                  <span className="text-xs text-brand-800">{ann.message}</span>
                ) : null}
              </div>
              {ann.href ? (
                ann.href.startsWith("/") ? (
                  <Link
                    to={ann.href}
                    className="text-xs font-semibold text-brand-700 underline hover:text-navy"
                  >
                    View →
                  </Link>
                ) : (
                  <a
                    href={ann.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-semibold text-brand-700 underline hover:text-navy"
                  >
                    View →
                  </a>
                )
              ) : null}
            </div>
          ))}
        </section>
      ) : null}

      {/* 1. Hero Section + Quick Actions */}
      <div>
        <motion.section
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-navy via-navy to-brand-600 text-white shadow-[var(--shadow-overlay)]"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-accent/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-brand-500/30 blur-3xl"
          />

          <div className="relative grid items-center gap-8 p-5 sm:p-10 lg:grid-cols-12 lg:gap-10 lg:p-12 lg:pb-16">
            <div className="space-y-5 lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white sm:text-sm">
                <Zap className="h-4 w-4 text-accent" aria-hidden="true" />
                <span>
                  {cityLabel
                    ? `${cityLabel} · Electric Two-Wheelers Only`
                    : "Electric Two-Wheelers Only"}
                </span>
              </div>

              <h1 className="font-display text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
                Buy, service and repair your EV scooter
              </h1>

              <p className="max-w-xl text-sm leading-relaxed text-brand-100 sm:text-base">
                Dedicated electric scooter showroom, diagnostic service bay, and spare parts counter
                {cityLabel ? ` in ${cityLabel}` : ""}. Built exclusively for electric two-wheelers.
              </p>

              <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:flex-wrap sm:items-center">
                <Link to="/scooters" className="w-full sm:w-auto">
                  <Button variant="accent" size="lg" withArrow className="w-full sm:w-auto">
                    Explore Scooters
                  </Button>
                </Link>
                <Link to="/appointments" className="w-full sm:w-auto">
                  <Button
                    variant="outline"
                    size="lg"
                    className="w-full border-white bg-white text-navy hover:bg-brand-100 sm:w-auto"
                  >
                    <Wrench className="h-4 w-4 text-brand-600" aria-hidden="true" />
                    Book Service
                  </Button>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="group overflow-hidden rounded-2xl border border-white/15 bg-navy shadow-[0_20px_48px_-12px_rgba(0,0,0,0.45)]">
                <div className="relative aspect-[4/3] w-full overflow-hidden">
                  <img
                    src="/brand/shop.jpg"
                    alt={`${centerName} showroom and service bay`}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-navy/65 via-transparent to-transparent" />
                  <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2 rounded-xl bg-navy/85 px-3.5 py-2 text-xs text-white backdrop-blur-sm">
                    <span className="truncate font-medium">
                      {centerName}
                      {cityLabel ? ` · ${cityLabel}` : ""}
                    </span>
                    {hasOperatingHours ? (
                      <span className="shrink-0 font-semibold text-accent tabular-nums">
                        {openTime} – {closeTime}
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.section>

        {/* 2. Three Quick Actions */}
        <motion.section
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          aria-label="Quick actions"
          className="relative z-10 mt-5 grid grid-cols-1 gap-4 md:-mt-8 md:grid-cols-3 md:gap-5 md:px-4"
        >
          {QUICK_ACTIONS.map((action) => {
            const Icon = action.icon;
            return (
              <motion.div key={action.to} variants={fadeUp} {...cardLift}>
                <Link
                  to={action.to}
                  className={[
                    "flex h-full items-start gap-4 rounded-2xl border border-border bg-surface p-5 shadow-card transition-all duration-200 hover:shadow-[var(--shadow-card-hover)]",
                    action.hoverBorderClass,
                  ].join(" ")}
                >
                  <div
                    className={[
                      "flex h-12 w-12 shrink-0 items-center justify-center rounded-xl",
                      action.iconWrapClass,
                    ].join(" ")}
                  >
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <h2 className="font-display text-lg font-semibold text-navy">
                      {action.title}
                    </h2>
                    <p className="text-sm leading-relaxed text-ink-muted">
                      {action.description}
                    </p>
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </motion.section>
      </div>

      {/* CMS Banners */}
      {isSettingsLoading ? (
        <section
          aria-label="Featured promotions"
          className="grid gap-5 md:grid-cols-2"
        >
          <Skeleton className="aspect-[16/6] w-full rounded-2xl" />
          <Skeleton className="aspect-[16/6] w-full rounded-2xl" />
        </section>
      ) : isSettingsError ? (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-danger-50 p-4">
          <p className="text-sm text-ink">
            Could not load service center banners and settings.
          </p>
          <Button variant="outline" size="sm" onClick={() => refetchSettings()}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Retry
          </Button>
        </section>
      ) : banners.length > 0 ? (
        <motion.section
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={VIEWPORT_ONCE}
          aria-label="Featured promotions"
          className="space-y-5"
        >
          <h2 className="font-display text-2xl font-bold tracking-tight text-navy sm:text-3xl">
            Featured Updates
          </h2>
          <div
            className={[
              "grid gap-5",
              banners.length > 1 ? "md:grid-cols-2" : "grid-cols-1",
            ].join(" ")}
          >
            {banners.map((banner, idx) => (
              <BannerCard
                key={banner.id || banner._id || idx}
                banner={banner}
                prefersReducedMotion={prefersReducedMotion}
              />
            ))}
          </div>
        </motion.section>
      ) : null}

      {/* 3. Featured Scooters — hidden when none exist */}
      {isScootersLoading || isScootersError || featuredScooters.length > 0 ? (
        <motion.section
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={VIEWPORT_ONCE}
          aria-label="Featured electric scooters"
          className="space-y-6"
        >
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="space-y-1">
              <h2 className="font-display text-2xl font-bold tracking-tight text-navy sm:text-3xl">
                Featured Scooters
              </h2>
              <p className="text-sm text-ink-muted sm:text-base">
                Electric two-wheeler models available for test rides
                {cityLabel ? ` in ${cityLabel}.` : "."}
              </p>
            </div>
            <Link
              to="/scooters"
              className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700"
            >
              View all scooters
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {isScootersLoading ? (
            <div className="grid gap-6 md:grid-cols-3">
              {Array.from({ length: 3 }).map((_, idx) => (
                <SkeletonCard key={idx} />
              ))}
            </div>
          ) : isScootersError ? (
            <div className="space-y-3 rounded-2xl border border-red-200 bg-danger-50 p-6 text-center">
              <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-white text-danger-600 shadow-sm">
                <AlertCircle className="h-5 w-5" aria-hidden="true" />
              </div>
              <p className="text-sm text-ink-muted">
                {getApiErrorMessage(scootersError, "Could not load scooters.")}
              </p>
              <Button variant="outline" size="sm" onClick={() => refetchScooters()}>
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Try again
              </Button>
            </div>
          ) : (
            <motion.div
              variants={staggerContainer}
              initial="hidden"
              whileInView="visible"
              viewport={VIEWPORT_ONCE}
              className="grid gap-6 md:grid-cols-3"
            >
              {featuredScooters.map((scooter) => (
                <motion.div
                  key={scooter.id || scooter._id || scooter.slug}
                  variants={fadeUp}
                >
                  <ScooterCard scooter={scooter} />
                </motion.div>
              ))}
            </motion.div>
          )}
        </motion.section>
      ) : null}

      {/* 4. Discounted Spare Parts — hidden when none exist */}
      {isPartsLoading || isPartsError || discountedParts.length > 0 ? (
        <motion.section
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={VIEWPORT_ONCE}
          aria-label="Discounted spare parts"
          className="space-y-6 rounded-2xl border border-border bg-surface-muted p-5 sm:p-8"
        >
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="space-y-1">
              <h2 className="font-display text-2xl font-bold tracking-tight text-navy sm:text-3xl">
                Discounted Spare Parts
              </h2>
              <p className="text-sm text-ink-muted sm:text-base">
                Current offers on spare parts — order directly or book fitting at our service bay.
              </p>
            </div>
            <Link
              to="/parts"
              className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700"
            >
              Shop all parts
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {isPartsLoading ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 3 }).map((_, idx) => (
                <SkeletonCard key={idx} />
              ))}
            </div>
          ) : isPartsError ? (
            <div className="space-y-3 rounded-2xl border border-red-200 bg-danger-50 p-6 text-center">
              <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-white text-danger-600 shadow-sm">
                <AlertCircle className="h-5 w-5" aria-hidden="true" />
              </div>
              <p className="text-sm text-ink-muted">
                {getApiErrorMessage(partsError, "Could not load spare parts.")}
              </p>
              <Button variant="outline" size="sm" onClick={() => refetchParts()}>
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Try again
              </Button>
            </div>
          ) : (
            <motion.div
              variants={staggerContainer}
              initial="hidden"
              whileInView="visible"
              viewport={VIEWPORT_ONCE}
              className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
            >
              {discountedParts.map((part) => (
                <motion.div
                  key={part.id || part._id || part.slug}
                  variants={fadeUp}
                >
                  <PartCard part={part} />
                </motion.div>
              ))}
            </motion.div>
          )}
        </motion.section>
      ) : null}

      {/* 5. How Service Works in 3 Steps */}
      <motion.section
        id="service-steps"
        variants={fadeUp}
        initial="hidden"
        whileInView="visible"
        viewport={VIEWPORT_ONCE}
        aria-label="How service works"
        className="space-y-6"
      >
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <h2 className="font-display text-2xl font-bold tracking-tight text-navy sm:text-3xl">
              How Service Works in 3 Steps
            </h2>
            <p className="text-sm text-ink-muted sm:text-base">
              Straightforward electric two-wheeler diagnostics and transparent estimates.
            </p>
          </div>
          <Link to="/appointments">
            <Button variant="outline" size="sm" withArrow>
              Book Service
            </Button>
          </Link>
        </div>

        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={VIEWPORT_ONCE}
          className="grid gap-5 md:grid-cols-3"
        >
          {SERVICE_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <motion.article
                key={item.step}
                variants={fadeUp}
                {...cardLift}
                className="flex h-full flex-col gap-4 rounded-2xl border border-border bg-surface p-6 shadow-card transition-shadow duration-200 hover:shadow-[var(--shadow-card-hover)]"
              >
                <div
                  className={[
                    "flex h-12 w-12 items-center justify-center rounded-xl",
                    item.iconWrapClass,
                  ].join(" ")}
                >
                  <Icon className="h-6 w-6" aria-hidden="true" />
                </div>
                <header className="space-y-1">
                  <span className="text-xs font-semibold uppercase tracking-wide text-brand-600">
                    {item.step}
                  </span>
                  <h3 className="font-display text-lg font-semibold text-navy">
                    {item.title}
                  </h3>
                </header>
                <p className="text-sm leading-relaxed text-ink-muted">
                  {item.description}
                </p>
              </motion.article>
            );
          })}
        </motion.div>
      </motion.section>

      {/* Quick WhatsApp Enquiry */}
      <motion.section
        id="enquiry"
        variants={fadeUp}
        initial="hidden"
        whileInView="visible"
        viewport={VIEWPORT_ONCE}
        aria-label="Quick enquiry form"
        className="rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-8"
      >
        <div className="mx-auto max-w-3xl">
          <WhatsAppEnquiryForm
            idPrefix="home-enquiry"
            title="Quick Enquiry on WhatsApp"
            description="No login needed. Send your question about scooters, service, or spare parts directly to our team."
          />
        </div>
      </motion.section>

      {/* 6. Visit Us */}
      <motion.section
        id="visit-us"
        variants={fadeUp}
        initial="hidden"
        whileInView="visible"
        viewport={VIEWPORT_ONCE}
        aria-label="Visit our service center"
        className="overflow-hidden rounded-2xl border border-border bg-surface shadow-card"
      >
        <div className={mapsEmbedSrc ? "grid lg:grid-cols-12" : "grid"}>
          {mapsEmbedSrc ? (
            <div className="h-72 w-full bg-surface-muted sm:h-80 lg:col-span-7 lg:h-full lg:min-h-[360px]">
              <iframe
                title={`${centerName} location map`}
                src={mapsEmbedSrc}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="h-full w-full border-0"
                allowFullScreen
              />
            </div>
          ) : null}

          <div
            className={[
              "flex flex-col justify-between gap-6 p-6 sm:p-8",
              mapsEmbedSrc ? "lg:col-span-5" : "",
            ].join(" ")}
          >
            <div className="space-y-4">
              <h2 className="font-display text-2xl font-bold tracking-tight text-navy sm:text-3xl">
                {cityLabel ? `Visit Us in ${cityLabel}` : "Visit Our Service Center"}
              </h2>
              <p className="text-sm leading-relaxed text-ink-muted">
                Walk in for electric scooter test rides, spare parts pickup, or scheduled bay service.
              </p>

              <div className="space-y-3 pt-1">
                {shopAddress ? (
                  <div className="flex items-start gap-3">
                    <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" aria-hidden="true" />
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-navy">
                        Showroom &amp; Service Bay
                      </p>
                      <p className="text-sm text-ink-muted">{shopAddress}</p>
                    </div>
                  </div>
                ) : null}

                {hasOperatingHours ? (
                  <div className="flex items-start gap-3">
                    <Clock className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" aria-hidden="true" />
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-navy">
                        Operating Hours
                      </p>
                      <p className="text-sm text-ink-muted">
                        {operatingDays}: {openTime} – {closeTime}
                      </p>
                    </div>
                  </div>
                ) : null}

                {phones.length > 0 ? (
                  <div className="flex items-start gap-3">
                    <Phone className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" aria-hidden="true" />
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-navy">
                        Phone
                      </p>
                      <div className="flex flex-wrap gap-x-3 gap-y-1">
                        {phones.map((num, idx) => (
                          <a
                            key={`${num}-${idx}`}
                            href={toTelHref(num)}
                            className="text-sm font-semibold text-brand-600 underline hover:text-brand-700 tabular-nums"
                          >
                            +91 {formatIndianPhone(num)}
                          </a>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>

            {whatsappHref || mapsHref || instagram ? (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {whatsappHref ? (
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full"
                  >
                    <Button variant="accent" size="md" className="w-full">
                      <MessageCircle className="h-4 w-4" aria-hidden="true" />
                      WhatsApp
                    </Button>
                  </a>
                ) : null}

                {mapsHref ? (
                  <a
                    href={mapsHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full"
                  >
                    <Button variant="primary" size="md" className="w-full">
                      <Navigation className="h-4 w-4" aria-hidden="true" />
                      Directions
                    </Button>
                  </a>
                ) : null}

                {instagram ? (
                  <a
                    href={instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="sm:col-span-2"
                  >
                    <Button variant="outline" size="md" className="w-full">
                      <Instagram className="h-4 w-4 text-brand-600" aria-hidden="true" />
                      Instagram
                    </Button>
                  </a>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      </motion.section>
    </div>
  );
}
