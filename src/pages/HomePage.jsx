import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { motion, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  BatteryCharging,
  Bike,
  CarFront,
  MapPin,
  MessageCircle,
  Navigation,
  Package,
  Phone,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Tag,
  Wrench,
} from "lucide-react";
import { api, getApiErrorMessage } from "../lib/api";
import { formatPaise } from "../lib/format";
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
import { Badge, Button, Skeleton, SkeletonCard, useToast } from "../components/ui";
import { PartCard } from "../components/parts/PartCard";

function BannerCard({ banner }) {
  const imageSrc = getPartImageUrl(banner.imageUrl, "tr=w-1200,f-auto,q-80");
  const isInternalHref =
    typeof banner.href === "string" && banner.href.startsWith("/");

  const content = (
    <div className="group relative overflow-hidden rounded-2xl border border-border bg-surface shadow-card transition-shadow hover:shadow-md">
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
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/30 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-4 text-white sm:p-6">
          <h3 className="text-base font-bold sm:text-xl">{banner.title}</h3>
          {banner.subtitle ? (
            <p className="mt-1 line-clamp-2 text-xs text-slate-200 sm:text-sm">
              {banner.subtitle}
            </p>
          ) : null}
        </div>
      </div>
    </div>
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
    <div className="space-y-10">
      {announcements.length > 0 ? (
        <section aria-label="Center announcements" className="space-y-2">
          {announcements.map((ann, idx) => (
            <div
              key={ann.id || idx}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-brand-200 bg-brand-50 px-4 py-2.5 text-sm text-brand-900"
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
                    className="text-xs font-semibold text-brand-700 underline hover:text-brand-900"
                  >
                    View →
                  </Link>
                ) : (
                  <a
                    href={ann.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-semibold text-brand-700 underline hover:text-brand-900"
                  >
                    View →
                  </a>
                )
              ) : null}
            </div>
          ))}
        </section>
      ) : null}
      <motion.section
        initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: prefersReducedMotion ? 0 : 0.25 }}
        className="overflow-hidden rounded-2xl border border-border bg-surface shadow-card"
      >
        <div className="grid items-stretch lg:grid-cols-2">
          <div className="flex flex-col justify-center space-y-4 p-5 sm:p-8 lg:p-10">
            <Badge variant="accent" className="w-fit">
              <BatteryCharging className="h-3.5 w-3.5" aria-hidden="true" />
              Ola S1 &amp; EV Rickshaw Service Center
            </Badge>

            <h1 className="text-2xl font-bold tracking-tight text-navy sm:text-4xl">
              {centerName}
            </h1>

            <p className="text-sm leading-relaxed text-ink-muted sm:text-base">
              Order EV spare parts for pickup or delivery, or schedule a{" "}
              <span className="font-semibold text-navy">Replace on Center</span>{" "}
              installation slot with upfront labor pricing.
            </p>

            <p className="flex items-start gap-1.5 text-xs text-ink-muted">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
              <span>
                {shopAddress} · Open {openTime} – {closeTime}
              </span>
            </p>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <Link to="/appointments">
                <Button variant="primary" size="lg">
                  <Wrench className="h-4 w-4" aria-hidden="true" />
                  Book Service
                </Button>
              </Link>
              <Link to="/parts">
                <Button variant="outline" size="lg">
                  Shop Parts
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
              <a href={telHref}>
                <Button variant="accent" size="sm">
                  <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                  Call {formatIndianPhone(primaryPhone)}
                </Button>
              </a>
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Button variant="secondary" size="sm">
                  <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  WhatsApp
                </Button>
              </a>
              <a
                href={mapsHref}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Button variant="outline" size="sm">
                  <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
                  Directions
                </Button>
              </a>
            </div>
          </div>

          <div className="relative aspect-[4/3] w-full overflow-hidden bg-navy lg:aspect-auto lg:min-h-[340px]">
            <img
              src="/brand/shop.jpg"
              alt={`${centerName} service center in Jhotwara, Jaipur`}
              className="h-full w-full object-cover"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-navy/30 via-transparent to-transparent" />
          </div>
        </div>
      </motion.section>

      {isSettingsLoading ? (
        <section aria-label="Featured promotions" className="grid gap-4 md:grid-cols-2">
          <Skeleton className="aspect-[16/6] w-full rounded-2xl" />
          <Skeleton className="aspect-[16/6] w-full rounded-2xl" />
        </section>
      ) : isSettingsError ? (
        <section className="rounded-xl border border-red-200 bg-danger-50 p-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-ink">
            Could not load service center banners and settings.
          </p>
          <Button variant="outline" size="sm" onClick={() => refetchSettings()}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Retry
          </Button>
        </section>
      ) : banners.length > 0 ? (
        <section aria-label="Featured promotions" className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold tracking-tight text-ink sm:text-xl">
              Featured Updates
            </h2>
          </div>
          <div
            className={[
              "grid gap-4",
              banners.length > 1 ? "md:grid-cols-2" : "grid-cols-1",
            ].join(" ")}
          >
            {banners.map((banner, idx) => (
              <BannerCard key={banner.id || banner._id || idx} banner={banner} />
            ))}
          </div>
        </section>
      ) : null}

      <section aria-label="Shop by vehicle category" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold tracking-tight text-navy sm:text-xl">
            Shop by Vehicle
          </h2>
          <Link
            to="/parts"
            className="inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:text-brand-800"
          >
            View all parts
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Link
            to="/parts?vehicleType=OLA_S1"
            className="group rounded-xl border border-border bg-surface p-5 shadow-card transition-all hover:border-brand-300 hover:shadow-md space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                <Bike className="h-5 w-5" aria-hidden="true" />
              </div>
              <ArrowRight
                className="h-4 w-4 text-ink-subtle transition-transform group-hover:translate-x-0.5 group-hover:text-brand-600"
                aria-hidden="true"
              />
            </div>
            <div>
              <h3 className="text-base font-semibold text-ink">Ola S1 Scooters</h3>
              <p className="mt-1 text-sm text-ink-muted">
                Tyres, brake pads, suspension, chargers, and electrical spares compatible with Ola S1 models.
              </p>
            </div>
          </Link>

          <Link
            to="/parts?vehicleType=EV_RICKSHAW"
            className="group rounded-xl border border-border bg-surface p-5 shadow-card transition-all hover:border-brand-300 hover:shadow-md space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-info-50 text-info-700">
                <CarFront className="h-5 w-5" aria-hidden="true" />
              </div>
              <ArrowRight
                className="h-4 w-4 text-ink-subtle transition-transform group-hover:translate-x-0.5 group-hover:text-brand-600"
                aria-hidden="true"
              />
            </div>
            <div>
              <h3 className="text-base font-semibold text-ink">EV Rickshaws</h3>
              <p className="mt-1 text-sm text-ink-muted">
                Heavy-duty controllers, motors, batteries, and suspension components for commercial e-rickshaws.
              </p>
            </div>
          </Link>

          <Link
            to="/parts?vehicleType=UNIVERSAL"
            className="group rounded-xl border border-border bg-surface p-5 shadow-card transition-all hover:border-brand-300 hover:shadow-md space-y-3 sm:col-span-2 lg:col-span-1"
          >
            <div className="flex items-center justify-between">
              <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-surface-muted text-ink">
                <Sparkles className="h-5 w-5" aria-hidden="true" />
              </div>
              <ArrowRight
                className="h-4 w-4 text-ink-subtle transition-transform group-hover:translate-x-0.5 group-hover:text-brand-600"
                aria-hidden="true"
              />
            </div>
            <div>
              <h3 className="text-base font-semibold text-ink">Universal EV Parts</h3>
              <p className="mt-1 text-sm text-ink-muted">
                Service kits, fasteners, bulbs, and multi-fitment accessories across EV platforms.
              </p>
            </div>
          </Link>
        </div>
      </section>

      <section aria-label="Discounted spare parts" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Tag className="h-5 w-5 text-brand-600" aria-hidden="true" />
            <h2 className="text-lg font-bold tracking-tight text-navy sm:text-xl">
              Discounted Parts
            </h2>
          </div>
          <Link
            to="/parts"
            className="inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:text-brand-800"
          >
            Shop all parts
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {isPartsLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, idx) => (
              <SkeletonCard key={idx} />
            ))}
          </div>
        ) : isPartsError ? (
          <div className="rounded-xl border border-red-200 bg-danger-50 p-6 text-center space-y-3">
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
          <div className="rounded-xl border border-border bg-surface p-6 text-center shadow-card space-y-3">
            <p className="text-sm text-ink-muted">
              No discounted parts are active right now. Explore our full catalog for all available spares.
            </p>
            <Link to="/parts">
              <Button variant="outline" size="sm">
                Browse Parts Store
              </Button>
            </Link>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {discountedParts.map((part) => (
              <PartCard key={part.id || part._id || part.slug} part={part} />
            ))}
          </div>
        )}
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-xl border border-border bg-surface p-5 shadow-card space-y-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
            <Package className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="text-base font-semibold text-ink">Buy or Replace on Center</h2>
          <p className="text-sm text-ink-muted">
            Choose standalone part purchase or bundle installation at our service bays with upfront labor fees.
          </p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-5 shadow-card space-y-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-info-50 text-info-700">
            <Wrench className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="text-base font-semibold text-ink">Live Bay Capacity</h2>
          <p className="text-sm text-ink-muted">
            {isSettingsLoading ? (
              <Skeleton className="mt-1 h-4 w-44" />
            ) : (
              <>
                {settings?.slotCapacity ?? 2} concurrent service bays available per hourly slot (
                {openTime} – {closeTime}).
              </>
            )}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-5 shadow-card space-y-2 sm:col-span-2 lg:col-span-1">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-success-50 text-success-700">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="text-base font-semibold text-ink">Transparent Pricing</h2>
          <p className="text-sm text-ink-muted">
            {isSettingsLoading ? (
              <Skeleton className="mt-1 h-4 w-48" />
            ) : (
              <>
                Standard labor starts at {formatPaise(settings?.defaultLaborCharge ?? 15000)} +{" "}
                {settings?.gstPercent ?? 18}% GST, computed server-side.
              </>
            )}
          </p>
        </div>
      </section>

      <section
        aria-label="Service center location map"
        className="overflow-hidden rounded-2xl border border-border bg-surface shadow-card"
      >
        <div className="grid lg:grid-cols-5">
          <div className="flex flex-col justify-center space-y-4 p-5 sm:p-8 lg:col-span-2">
            <Badge variant="accent" className="w-fit">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              Visit Us
            </Badge>
            <h2 className="text-lg font-bold tracking-tight text-navy sm:text-xl">
              Find {centerName}
            </h2>
            <p className="text-sm leading-relaxed text-ink-muted">
              {shopAddress}
            </p>
            <p className="text-xs font-medium text-ink-muted">
              {settings?.operatingHours?.days || DEFAULT_SHOP.operatingHours.days}:{" "}
              {openTime} – {closeTime}
            </p>
            <div className="flex flex-wrap gap-2 text-xs text-ink-muted">
              {phones.map((num, idx) => (
                <a
                  key={`${num}-${idx}`}
                  href={toTelHref(num)}
                  className="inline-flex items-center gap-1 rounded-lg border border-border bg-canvas px-2.5 py-1.5 font-medium text-navy hover:border-brand-300 hover:text-brand-600 transition-colors"
                >
                  <Phone className="h-3 w-3 text-accent" aria-hidden="true" />
                  {formatIndianPhone(num)}
                </a>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <a href={mapsHref} target="_blank" rel="noopener noreferrer">
                <Button variant="primary" size="sm">
                  <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
                  Get Directions
                </Button>
              </a>
              <a href={whatsappHref} target="_blank" rel="noopener noreferrer">
                <Button variant="outline" size="sm">
                  <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  WhatsApp
                </Button>
              </a>
            </div>
          </div>

          <div className="h-72 w-full bg-surface-muted sm:h-80 lg:col-span-3 lg:h-full lg:min-h-[320px]">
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
      </section>
    </div>
  );
}
