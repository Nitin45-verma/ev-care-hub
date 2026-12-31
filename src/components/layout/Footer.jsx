import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { MapPin, Clock, Phone, Instagram } from "lucide-react";
import { api } from "../../lib/api";
import {
  BRAND_NAME,
  DEFAULT_SHOP,
  formatFullAddress,
  formatIndianPhone,
  formatTime12h,
  getAllShopPhones,
  toTelHref,
} from "../../lib/shop";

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
  const operatingHours = settings?.operatingHours || DEFAULT_SHOP.operatingHours;
  const hours = `${operatingHours.days}: ${formatTime12h(operatingHours.open)} – ${formatTime12h(operatingHours.close)}`;
  const address = formatFullAddress(settings?.address);
  const phones = getAllShopPhones(settings);
  const instagram = settings?.instagram ?? DEFAULT_SHOP.instagram;

  return (
    <footer className="border-t border-navy-900 bg-navy text-white print:hidden">
      <div className="mx-auto max-w-6xl px-4 py-8">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-3">
            <Link
              to="/"
              className="inline-block rounded-xl bg-white p-2.5 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <img
                src="/brand/logo-full.png"
                alt={centerName}
                className="h-14 w-auto object-contain"
              />
            </Link>
            <p className="text-xs leading-relaxed text-white/80">
              EV spare parts, transparent labor, and dedicated service bays for Ola Electric scooters and EV rickshaws.
            </p>
            {instagram ? (
              <a
                href={instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-navy hover:bg-accent-600 transition-colors"
              >
                <Instagram className="h-3.5 w-3.5" aria-hidden="true" />
                Instagram
              </a>
            ) : null}
          </div>

          <div className="space-y-2.5 text-xs text-white/85">
            <p className="font-semibold text-white uppercase tracking-wider">
              Service Center
            </p>
            <p className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
              <span>{address}</span>
            </p>
            <p className="flex items-center gap-2">
              <Clock className="h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
              <span>{hours}</span>
            </p>
            {phones.length > 0 ? (
              <div className="flex items-start gap-2">
                <Phone className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
                <div className="flex flex-wrap gap-x-2 gap-y-1">
                  {phones.map((num, idx) => (
                    <a
                      key={`${num}-${idx}`}
                      href={toTelHref(num)}
                      className="hover:text-accent transition-colors whitespace-nowrap"
                    >
                      {formatIndianPhone(num)}
                    </a>
                  ))}
                </div>
              </div>
            ) : null}
          </div>

          <div className="space-y-2.5 text-xs">
            <p className="font-semibold text-white uppercase tracking-wider">
              Quick Links
            </p>
            <ul className="space-y-1.5 text-white/85">
              <li>
                <Link to="/parts" className="hover:text-accent transition-colors">
                  Spare Parts Store
                </Link>
              </li>
              <li>
                <Link to="/appointments" className="hover:text-accent transition-colors">
                  Book Service Appointment
                </Link>
              </li>
              <li>
                <Link to="/account" className="hover:text-accent transition-colors">
                  My Account
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 border-t border-white/15 pt-4 flex flex-col gap-2 text-xs text-white/70 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} {centerName}. All rights reserved.</p>
          <p>Independent EV service center — not affiliated with or endorsed by Ola Electric.</p>
        </div>
      </div>
    </footer>
  );
}
