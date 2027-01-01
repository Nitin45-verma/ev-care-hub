import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { MapPin, Clock, Phone, Instagram, ArrowUpRight } from "lucide-react";
import { api } from "../../lib/api";
import {
  BRAND_NAME,
  formatFullAddress,
  formatIndianPhone,
  formatTime12h,
  getAllShopPhones,
  toTelHref,
} from "../../lib/shop";
import { Button } from "../ui";

export function Footer() {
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
  const operatingHours = settings?.operatingHours;
  const hours =
    operatingHours?.days && operatingHours?.open && operatingHours?.close
      ? `${operatingHours.days}: ${formatTime12h(operatingHours.open)} – ${formatTime12h(operatingHours.close)}`
      : "";
  const address = formatFullAddress(settings?.address);
  const phones = getAllShopPhones(settings);
  const instagram = settings?.instagram || "";
  const cityLabel = settings?.address?.city || "";

  return (
    <footer className="border-t border-white/10 bg-navy text-white print:hidden">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-4">
            <Link
              to="/"
              className="inline-block rounded-xl bg-white p-2.5 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <img
                src="/brand/logo-full.png"
                alt={centerName}
                className="h-11 w-auto object-contain"
              />
            </Link>
            <p className="max-w-xs text-sm leading-relaxed text-white/80">
              Electric two-wheeler showroom, spare parts counter, and diagnostic service center
              {cityLabel ? ` in ${cityLabel}.` : "."}
            </p>
            {instagram ? (
              <div>
                <a
                  href={instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Button variant="accent" size="sm">
                    <Instagram className="h-3.5 w-3.5" aria-hidden="true" />
                    Instagram
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                </a>
              </div>
            ) : null}
          </div>

          <div className="space-y-3 text-sm text-white/85">
            <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-white">
              Showroom &amp; Service Center
            </h3>
            {address ? (
              <p className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                <span className="leading-relaxed">{address}</span>
              </p>
            ) : null}
            {hours ? (
              <p className="flex items-center gap-2.5">
                <Clock className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                <span>{hours}</span>
              </p>
            ) : null}
            {phones.length > 0 ? (
              <div className="flex items-start gap-2.5">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                <div className="flex flex-wrap gap-x-3 gap-y-1">
                  {phones.map((num, idx) => (
                    <a
                      key={`${num}-${idx}`}
                      href={toTelHref(num)}
                      className="font-medium text-white transition-colors hover:text-accent whitespace-nowrap tabular-nums"
                    >
                      {formatIndianPhone(num)}
                    </a>
                  ))}
                </div>
              </div>
            ) : null}
          </div>

          <div className="space-y-3 text-sm">
            <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-white">
              Quick Links
            </h3>
            <ul className="space-y-2 text-white/80">
              <li>
                <Link to="/scooters" className="transition-colors hover:text-accent">
                  Electric Scooters
                </Link>
              </li>
              <li>
                <Link to="/parts" className="transition-colors hover:text-accent">
                  Spare Parts Store
                </Link>
              </li>
              <li>
                <Link to="/appointments" className="transition-colors hover:text-accent">
                  Book Service Appointment
                </Link>
              </li>
              <li>
                <Link to="/cart" className="transition-colors hover:text-accent">
                  Cart &amp; Checkout
                </Link>
              </li>
              <li>
                <Link to="/contact" className="transition-colors hover:text-accent">
                  Contact &amp; Enquiry
                </Link>
              </li>
              <li>
                <Link to="/account" className="transition-colors hover:text-accent">
                  My Account
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-white/15 pt-6 text-xs text-white/70 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} {centerName}. Electric two-wheelers only.</p>
          <p>Independent EV store and service center, not affiliated with Ola Electric.</p>
        </div>
      </div>
    </footer>
  );
}
