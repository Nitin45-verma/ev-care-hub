import { useQuery } from "@tanstack/react-query";
import { motion, useReducedMotion } from "framer-motion";
import {
  Clock,
  Instagram,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
} from "lucide-react";
import { api } from "../lib/api";
import { getFadeUpVariants } from "../lib/motion";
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
import { Button } from "../components/ui";
import { WhatsAppEnquiryForm } from "../components/enquiry/WhatsAppEnquiryForm";

export function ContactPage() {
  const prefersReducedMotion = useReducedMotion();
  const fadeUp = getFadeUpVariants(prefersReducedMotion);

  const { data: settings } = useQuery({
    queryKey: ["public-settings"],
    queryFn: async () => {
      const res = await api.get("/settings");
      return res.data?.data?.settings ?? null;
    },
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  const centerName = settings?.centerName || BRAND_NAME;
  const shopAddress = formatFullAddress(settings?.address);
  const phones = getAllShopPhones(settings);
  const primaryPhone = settings?.phone || "";
  const instagram = settings?.instagram || "";
  const mapsHref = buildMapsUrl(settings);
  const mapsEmbedSrc = buildMapsEmbedUrl(settings);
  const whatsappHref = toWhatsAppHref(primaryPhone);
  const operatingDays = settings?.operatingHours?.days || "";
  const openTime = formatTime12h(settings?.operatingHours?.open || "");
  const closeTime = formatTime12h(settings?.operatingHours?.close || "");
  const hasOperatingHours = Boolean(operatingDays && openTime && closeTime);

  return (
    <motion.div
      variants={fadeUp}
      initial="hidden"
      animate="visible"
      className="space-y-8"
    >
      <section className="rounded-2xl bg-navy p-6 text-white shadow-[var(--shadow-overlay)] sm:p-10">
        <div className="space-y-2 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-accent sm:text-sm">
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            Contact Us
          </span>
          <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-4xl">
            Send a Quick Enquiry
          </h1>
          <p className="text-sm text-brand-100 sm:text-base">
            Ask about electric scooters, service appointments, or spare parts. No login needed — your message opens directly in WhatsApp.
          </p>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        <section className="rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-8 lg:col-span-7">
          <WhatsAppEnquiryForm
            idPrefix="contact-enquiry"
            title="WhatsApp Enquiry Form"
            description="Fill in your details and we will open WhatsApp with a prefilled message."
          />
        </section>

        <aside className="space-y-5 rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6 lg:col-span-5">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-bold text-navy sm:text-xl">
              {centerName}
            </h2>
            <p className="text-xs text-ink-muted">
              Showroom, spare parts counter, and EV service center.
            </p>
          </div>

          <div className="space-y-3 text-sm">
            {shopAddress ? (
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" aria-hidden="true" />
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-navy">
                    Address
                  </p>
                  <p className="text-ink-muted">{shopAddress}</p>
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
                  <p className="text-ink-muted">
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
                        className="font-semibold text-brand-600 underline hover:text-brand-700 tabular-nums"
                      >
                        +91 {formatIndianPhone(num)}
                      </a>
                    ))}
                  </div>
                </div>
              </div>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {whatsappHref ? (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full"
              >
                <Button variant="accent" size="md" className="min-h-11 w-full">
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
                <Button variant="primary" size="md" className="min-h-11 w-full">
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
                <Button variant="outline" size="md" className="min-h-11 w-full">
                  <Instagram className="h-4 w-4 text-brand-600" aria-hidden="true" />
                  Instagram
                </Button>
              </a>
            ) : null}
          </div>
        </aside>
      </div>

      {mapsEmbedSrc ? (
        <section className="overflow-hidden rounded-2xl border border-border bg-surface shadow-card">
          <iframe
            title={`${centerName} location map`}
            src={mapsEmbedSrc}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="h-72 w-full border-0 sm:h-80"
            allowFullScreen
          />
        </section>
      ) : null}
    </motion.div>
  );
}
