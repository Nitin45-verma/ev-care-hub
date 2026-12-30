import { useQuery } from "@tanstack/react-query";
import { Mail, Phone, Shield, User } from "lucide-react";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { Badge, Skeleton } from "../components/ui";

export function AccountPage() {
  const { user: authUser } = useAuth();

  const { data: profile, isLoading } = useQuery({
    queryKey: ["auth-me"],
    queryFn: async () => {
      const res = await api.get("/auth/me");
      return res.data?.data?.user ?? null;
    },
    initialData: authUser || undefined,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink">My Account</h1>
          <p className="text-sm text-ink-muted">
            Your profile and active session details
          </p>
        </div>
        {profile?.role ? (
          <Badge variant={profile.role === "admin" ? "brand" : "neutral"}>
            <Shield className="h-3.5 w-3.5" aria-hidden="true" />
            {profile.role}
          </Badge>
        ) : null}
      </div>

      <div className="rounded-xl border border-border bg-surface p-5 shadow-card">
        {isLoading && !profile ? (
          <div className="space-y-3">
            <Skeleton className="h-5 w-44" />
            <Skeleton className="h-4 w-64" />
            <Skeleton className="h-4 w-36" />
          </div>
        ) : (
          <dl className="grid gap-4 sm:grid-cols-3">
            <div className="flex items-start gap-3">
              <User className="mt-0.5 h-4 w-4 text-brand-600 shrink-0" aria-hidden="true" />
              <div>
                <dt className="text-xs font-medium text-ink-subtle">Name</dt>
                <dd className="text-sm font-semibold text-ink">{profile?.name}</dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Mail className="mt-0.5 h-4 w-4 text-brand-600 shrink-0" aria-hidden="true" />
              <div>
                <dt className="text-xs font-medium text-ink-subtle">Email</dt>
                <dd className="break-all text-sm font-semibold text-ink">
                  {profile?.email}
                </dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="mt-0.5 h-4 w-4 text-brand-600 shrink-0" aria-hidden="true" />
              <div>
                <dt className="text-xs font-medium text-ink-subtle">Mobile</dt>
                <dd className="text-sm font-semibold text-ink">
                  {profile?.phone || "—"}
                </dd>
              </div>
            </div>
          </dl>
        )}
      </div>
    </div>
  );
}
