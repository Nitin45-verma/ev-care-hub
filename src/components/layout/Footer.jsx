import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Zap, MapPin, Clock, Phone } from "lucide-react";
import { api } from "../../lib/api";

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

  const centerName = settings?.centerName || "EV Care & Parts Hub";
  const hours = settings?.operatingHours
    ? `${settings.operatingHours.days}: ${settings.operatingHours.open} – ${settings.operatingHours.close}`
    : "Monday-Saturday: 09:00 – 18:00";
  const address = settings?.address
    ? [settings.address.line1, settings.address.city, settings.address.state]
        .filter(Boolean)
        .join(", ")
    : "EV Service Park, Bengaluru";

  return (
    <footer className="border-t border-border bg-surface print:hidden">
      <div className="mx-auto max-w-6xl px-4 py-8">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white">
                <Zap className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="font-bold text-ink">{centerName}</span>
            </div>
            <p className="text-xs leading-relaxed text-ink-muted">
              Quality EV spare parts, transparent labor, and dedicated service bays for Ola Electric scooters and EV rickshaws.
            </p>
          </div>

          <div className="space-y-2 text-xs text-ink-muted">
            <p className="font-semibold text-ink uppercase tracking-wider">
              Service Center
            </p>
            <p className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600" aria-hidden="true" />
              <span>{address}</span>
            </p>
            <p className="flex items-center gap-2">
              <Clock className="h-3.5 w-3.5 shrink-0 text-brand-600" aria-hidden="true" />
              <span>{hours}</span>
            </p>
            {settings?.phone ? (
              <p className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 shrink-0 text-brand-600" aria-hidden="true" />
                <span>{settings.phone}</span>
              </p>
            ) : null}
          </div>

          <div className="space-y-2 text-xs">
            <p className="font-semibold text-ink uppercase tracking-wider">
              Quick Links
            </p>
            <ul className="space-y-1.5 text-ink-muted">
              <li>
                <Link to="/parts" className="hover:text-brand-600 transition-colors">
                  Spare Parts Store
                </Link>
              </li>
              <li>
                <Link to="/appointments" className="hover:text-brand-600 transition-colors">
                  Book Service Appointment
                </Link>
              </li>
              <li>
                <Link to="/account" className="hover:text-brand-600 transition-colors">
                  My Account
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 border-t border-border pt-4 flex flex-col gap-2 text-xs text-ink-subtle sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} {centerName}. All rights reserved.</p>
          <p>Independent EV service center — not affiliated with or endorsed by Ola Electric.</p>
        </div>
      </div>
    </footer>
  );
}
