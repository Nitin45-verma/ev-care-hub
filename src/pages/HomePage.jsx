import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { motion, useReducedMotion } from "framer-motion";
import { Wrench, Package, ShieldCheck, ArrowRight, BatteryCharging } from "lucide-react";
import { api } from "../lib/api";
import { formatPaise } from "../lib/format";
import { Badge, Button, Skeleton, useToast } from "../components/ui";
import { useAuth } from "../context/AuthContext";

export function HomePage() {
  const prefersReducedMotion = useReducedMotion();
  const location = useLocation();
  const { toast } = useToast();
  const { isAuthenticated, user } = useAuth();

  useEffect(() => {
    if (location.state?.accessDenied) {
      toast({
        title: "Admin access required",
        description: "You do not have permission to view the admin area.",
        variant: "warning",
      });
    }
  }, [location.state, toast]);

  const { data: settings, isLoading } = useQuery({
    queryKey: ["public-settings"],
    queryFn: async () => {
      const res = await api.get("/settings");
      return res.data?.data?.settings ?? null;
    },
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  return (
    <div className="space-y-8">
      <motion.section
        initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: prefersReducedMotion ? 0 : 0.25 }}
        className="relative overflow-hidden rounded-2xl border border-border bg-surface p-6 shadow-card sm:p-10"
      >
        <div className="max-w-2xl space-y-4">
          <Badge variant="brand">
            <BatteryCharging className="h-3.5 w-3.5" aria-hidden="true" />
            Ola S1 &amp; EV Rickshaw Service Center
          </Badge>

          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-4xl">
            {settings?.centerName || "EV Care & Parts Hub"}
          </h1>

          <p className="text-sm leading-relaxed text-ink-muted sm:text-base">
            Order genuine EV spare parts for pickup or delivery, or schedule a{" "}
            <span className="font-medium text-ink">Replace on Center</span>{" "}
            installation slot with transparent labor pricing.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link to="/parts">
              <Button variant="primary" size="lg">
                Browse Parts
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </Link>
            <Link to="/appointments">
              <Button variant="outline" size="lg">
                Book Service
              </Button>
            </Link>
            {!isAuthenticated ? (
              <Link to="/login">
                <Button variant="ghost" size="lg">
                  Sign in
                </Button>
              </Link>
            ) : (
              <Link to="/account">
                <Button variant="ghost" size="lg">
                  Hi, {user?.name?.split(" ")[0] || "Rider"}
                </Button>
              </Link>
            )}
          </div>
        </div>
      </motion.section>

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
            {isLoading ? (
              <Skeleton className="mt-1 h-4 w-44" />
            ) : (
              <>
                {settings?.slotCapacity ?? 2} concurrent service bays available per hourly slot (
                {settings?.operatingHours?.open || "09:00"} –{" "}
                {settings?.operatingHours?.close || "18:00"}).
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
            {isLoading ? (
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
    </div>
  );
}
