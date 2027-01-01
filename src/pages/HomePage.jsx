import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { motion, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  BatteryCharging,
  Bike,
  CalendarClock,
  CheckCircle2,
  Clock,
  MapPin,
  MessageCircle,
  Navigation,
  Package,
  Phone,
  RotateCcw,
  Sparkles,
  Tag,
  Wrench,
} from "lucide-react";
import { api, getApiErrorMessage } from "../lib/api";
import { PART_IMAGE_FALLBACK, getPartImageUrl } from "../lib/parts";
import {
  BRAND_NAME,
  DEFAULT_SHOP,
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

const REPLACE_STEPS = [
  {
    step: "01",
    title: "Select Part & Mode",
    description:
      "Browse compatible spares and choose Replace on Center to see the part price and labor fee upfront.",
    icon: Package,
  },
  {
    step: "02",
    title: "Pick a Service Slot",
    description:
      "Select an available date and hourly bay slot at our Jhotwara service center.",
    icon: CalendarClock,
  },
  {
    step: "03",
    title: "Pay & Get Installed",
    description:
      "Complete checkout online and bring your scooter at your scheduled slot for installation.",
    icon: CheckCircle2,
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
    data: discountedParts = [],
    isLoading: isPartsLoading,
    isError: isPartsError,
    error: partsError,
    refetch: refetchParts,
  } = useQuery({
    queryKey: ["home-discounted-parts"],
    queryFn: async () => {
      const res = await api.get("/parts", {
        params: { limit: 24, sort: "newest" },
      });
      const items = res.data?.data?.items ?? [];
      return items.filter((part) => part.discountAmount > 0).slice(0, 6);
    },
    staleTime: 60 * 1000,
    retry: 1,
  });

  const banners = Array.isArray(settings?.banners) ? settings.banners : [];
  const announcements = Array.isArray(settings?.announcements)
    ? settings.announcements
    : [];
  const centerName = settings?.centerName || BRAND_NAME;
  const primaryPhone = settings?.phone || DEFAULT_SHOP.phone;
  const shopAddress = formatFullAddress(settings?.address);
  const operatingDays =
    settings?.operatingHours?.days || DEFAULT_SHOP.operatingHours.days;
  const openTime = formatTime12h(
    settings?.operatingHours?.open || DEFAULT_SHOP.operatingHours.open
  );
  const closeTime = formatTime12h(
    settings?.operatingHours?.close || DEFAULT_SHOP.operatingHours.close
  );
  const mapsHref = buildMapsUrl(settings);
  const mapsEmbedSrc = buildMapsEmbedUrl(settings);
  const phones = getAllShopPhones(settings);
  const telHref = toTelHref(primaryPhone);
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

      {/* Hero Section */}
      <motion.section
        variants={fadeUp}
        initial="hidden"
        animate="visible"
        className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-navy via-brand-900 to-brand-600 text-white shadow-[var(--shadow-overlay)]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-accent/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-brand-500/30 blur-3xl"
        />

        <div className="relative grid items-center gap-8 p-6 sm:p-10 lg:grid-cols-12 lg:gap-10 lg:p-12">
          <div className="space-y-6 lg:col-span-7">
            <Badge variant="accent" className="w-fit shadow-sm">
              <BatteryCharging className="h-3.5 w-3.5" aria-hidden="true" />
              Ola Electric Scooter Service Center
            </Badge>

            <div className="space-y-3">
              <h1 className="font-display text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
                {centerName}
              </h1>
              <p className="max-w-xl text-sm leading-relaxed text-white/85 sm:text-base">
                Order EV spare parts for pickup or delivery, or schedule a{" "}
                <span className="font-semibold text-accent-200">
                  Replace on Center
                </span>{" "}
                installation slot with upfront labor pricing.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link to="/appointments">
                <Button variant="accent" size="lg">
                  <Wrench className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Book Service
                </Button>
              </Link>
              <Link to="/parts">
                <Button variant="outlineDark" size="lg" withArrow>
                  Shop Parts
                </Button>
              </Link>
            </div>

            <div className="space-y-3 border-t border-white/15 pt-5">
              <p className="flex items-start gap-2 text-xs text-white/80 sm:text-sm">
                <MapPin
                  className="mt-0.5 h-4 w-4 shrink-0 text-accent"
                  aria-hidden="true"
                />
                <span>
                  {shopAddress} · {operatingDays}, {openTime} – {closeTime}
                </span>
              </p>

              <div className="flex flex-wrap items-center gap-2">
                <a href={telHref}>
                  <Button variant="outlineDark" size="sm">
                    <Phone className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                    Call {formatIndianPhone(primaryPhone)}
                  </Button>
                </a>
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Button variant="outlineDark" size="sm">
                    <MessageCircle
                      className="h-3.5 w-3.5 text-accent"
                      aria-hidden="true"
                    />
                    WhatsApp
                  </Button>
                </a>
                <a href={mapsHref} target="_blank" rel="noopener noreferrer">
                  <Button variant="outlineDark" size="sm">
                    <Navigation
                      className="h-3.5 w-3.5 text-accent"
                      aria-hidden="true"
                    />
                    Directions
                  </Button>
                </a>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="group rounded-2xl border border-white/20 bg-white/10 p-2.5 shadow-2xl backdrop-blur-sm">
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-navy-900">
                <img
                  src="/brand/shop.jpg"
                  alt={`${centerName} service center in Jhotwara, Jaipur`}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-navy/60 via-transparent to-transparent" />
                <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2 rounded-xl bg-navy/85 px-3 py-2 text-xs text-white backdrop-blur-sm">
                  <span className="font-medium truncate">
                    Jhotwara, Jaipur
                  </span>
                  <span className="shrink-0 font-semibold text-accent">
                    {openTime} – {closeTime}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.section>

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
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-xl font-bold tracking-tight text-navy sm:text-2xl">
              Featured Updates
            </h2>
          </div>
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

      {/* Vehicle Categories */}
      <motion.section
        variants={fadeUp}
        initial="hidden"
        whileInView="visible"
        viewport={VIEWPORT_ONCE}
        aria-label="Shop by vehicle category"
        className="space-y-5"
      >
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <h2 className="font-display text-xl font-bold tracking-tight text-navy sm:text-2xl">
              Shop by Vehicle
            </h2>
            <p className="text-sm text-ink-muted">
              Find spare parts filtered for your EV platform.
            </p>
          </div>
          <Link
            to="/parts"
            className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700"
          >
            View all parts
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={VIEWPORT_ONCE}
          className="grid gap-5 sm:grid-cols-2"
        >
          <motion.div variants={fadeUp} {...cardLift}>
            <Link
              to="/parts?vehicleType=OLA_S1"
              className="group flex h-full flex-col justify-between gap-4 rounded-2xl border border-border bg-surface p-6 shadow-card transition-all duration-200 hover:border-brand-300 hover:shadow-[var(--shadow-card-hover)]"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-600 transition-colors group-hover:bg-brand-600 group-hover:text-white">
                  <Bike className="h-6 w-6" aria-hidden="true" />
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600">
                  Browse
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </span>
              </div>
              <div>
                <h3 className="font-display text-lg font-bold text-navy">
                  Ola S1 Scooters
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                  Tyres, brake pads, suspension, chargers, and electrical spares compatible with Ola S1 models.
                </p>
              </div>
            </Link>
          </motion.div>

          <motion.div variants={fadeUp} {...cardLift}>
            <Link
              to="/parts?vehicleType=UNIVERSAL"
              className="group flex h-full flex-col justify-between gap-4 rounded-2xl border border-border bg-surface p-6 shadow-card transition-all duration-200 hover:border-brand-300 hover:shadow-[var(--shadow-card-hover)]"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent-50 text-accent-600 transition-colors group-hover:bg-accent group-hover:text-navy">
                  <Sparkles className="h-6 w-6" aria-hidden="true" />
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600">
                  Browse
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </span>
              </div>
              <div>
                <h3 className="font-display text-lg font-bold text-navy">
                  Universal EV Parts
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                  Service kits, fasteners, bulbs, and multi-fitment accessories across EV scooter platforms.
                </p>
              </div>
            </Link>
          </motion.div>
        </motion.div>
      </motion.section>

      {/* Discounted Parts */}
      <motion.section
        variants={fadeUp}
        initial="hidden"
        whileInView="visible"
        viewport={VIEWPORT_ONCE}
        aria-label="Discounted spare parts"
        className="space-y-5"
      >
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Tag className="h-5 w-5 text-accent" aria-hidden="true" />
              <h2 className="font-display text-xl font-bold tracking-tight text-navy sm:text-2xl">
                Discounted Parts
              </h2>
            </div>
            <p className="text-sm text-ink-muted">
              Current offers available for pickup, delivery, or center installation.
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
              {getApiErrorMessage(partsError, "Could not load discounted parts.")}
            </p>
            <Button variant="outline" size="sm" onClick={() => refetchParts()}>
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Try again
            </Button>
          </div>
        ) : discountedParts.length === 0 ? (
          <div className="space-y-3 rounded-2xl border border-border bg-surface p-8 text-center shadow-card">
            <p className="text-sm text-ink-muted">
              No discounted parts are active right now. Explore our full catalog for all available spares.
            </p>
            <Link to="/parts">
              <Button variant="outline" size="sm" withArrow>
                Browse Parts Store
              </Button>
            </Link>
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

      {/* How Replace on Center Works (3 Steps) */}
      <motion.section
        variants={fadeUp}
        initial="hidden"
        whileInView="visible"
        viewport={VIEWPORT_ONCE}
        aria-label="How Replace on Center works"
        className="space-y-5"
      >
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <Badge variant="brand" className="w-fit">
              <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
              3 Simple Steps
            </Badge>
            <h2 className="font-display text-xl font-bold tracking-tight text-navy sm:text-2xl">
              How Replace on Center Works
            </h2>
          </div>
          <Link to="/parts">
            <Button variant="outline" size="sm" withArrow>
              Explore Parts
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
          {REPLACE_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.step}
                variants={fadeUp}
                {...cardLift}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-surface p-6 shadow-card transition-shadow duration-200 hover:shadow-[var(--shadow-card-hover)]"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <span className="font-display text-2xl font-extrabold text-border-strong">
                    {item.step}
                  </span>
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-navy">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                    {item.description}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      </motion.section>

      {/* Location & Hours */}
      <motion.section
        variants={fadeUp}
        initial="hidden"
        whileInView="visible"
        viewport={VIEWPORT_ONCE}
        aria-label="Service center location and hours"
        className="overflow-hidden rounded-2xl border border-border bg-surface shadow-card"
      >
        <div className="grid lg:grid-cols-5">
          <div className="flex flex-col justify-center space-y-5 p-6 sm:p-8 lg:col-span-2">
            <Badge variant="accent" className="w-fit">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              Location &amp; Hours
            </Badge>

            <div className="space-y-2">
              <h2 className="font-display text-xl font-bold tracking-tight text-navy sm:text-2xl">
                Visit {centerName}
              </h2>
              <p className="text-sm leading-relaxed text-ink-muted">
                {shopAddress}
              </p>
            </div>

            <div className="flex items-center gap-2.5 rounded-xl border border-border bg-canvas px-3.5 py-2.5 text-sm font-medium text-navy">
              <Clock className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
              <span>
                {operatingDays}: {openTime} – {closeTime}
              </span>
            </div>

            <div className="flex flex-wrap gap-2 text-xs text-ink-muted">
              {phones.map((num, idx) => (
                <a
                  key={`${num}-${idx}`}
                  href={toTelHref(num)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-canvas px-3 py-2 font-semibold text-navy hover:border-brand-300 hover:text-brand-600 transition-colors"
                >
                  <Phone className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                  {formatIndianPhone(num)}
                </a>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <a href={mapsHref} target="_blank" rel="noopener noreferrer">
                <Button variant="primary" size="md">
                  <Navigation className="h-4 w-4" aria-hidden="true" />
                  Get Directions
                </Button>
              </a>
              <a href={whatsappHref} target="_blank" rel="noopener noreferrer">
                <Button variant="outline" size="md">
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  WhatsApp
                </Button>
              </a>
            </div>
          </div>

          <div className="h-72 w-full bg-surface-muted sm:h-80 lg:col-span-3 lg:h-full lg:min-h-[340px]">
            <iframe
              title={`${centerName} location map`}
              src={mapsEmbedSrc}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="h-full w-full border-0"
              allowFullScreen
            />
          </div>
        </div>
      </motion.section>
    </div>
  );
}
