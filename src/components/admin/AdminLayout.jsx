import { useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import {
  ArrowLeft,
  Bike,
  CalendarClock,
  LayoutDashboard,
  Menu,
  MessageSquare,
  Package,
  Receipt,
  Settings,
} from "lucide-react";
import { BRAND_NAME } from "../../lib/shop";
import { Button, Drawer } from "../ui";

const ADMIN_NAV_ITEMS = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/admin/bookings", label: "Bookings & Bays", icon: CalendarClock },
  { to: "/admin/orders", label: "Orders & Payments", icon: Receipt },
  { to: "/admin/parts", label: "Parts Inventory", icon: Package },
  { to: "/admin/scooters", label: "Scooters Showroom", icon: Bike },
  { to: "/admin/enquiries", label: "Enquiries", icon: MessageSquare },
  { to: "/admin/settings", label: "Settings CMS", icon: Settings },
];

function sidebarLinkClass({ isActive }) {
  return [
    "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
    isActive
      ? "bg-brand-50 text-brand-700"
      : "text-ink-muted hover:bg-surface-muted hover:text-ink",
  ].join(" ");
}

function SidebarContent({ onNavigate }) {
  return (
    <div className="flex h-full flex-col justify-between gap-6">
      <div className="space-y-4">
        <div className="flex items-center gap-2.5 px-2">
          <img
            src="/brand/logo-mark.png"
            alt=""
            className="h-9 w-9 shrink-0 rounded-lg object-contain"
          />
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-navy">{BRAND_NAME}</p>
            <p className="truncate text-[11px] text-ink-subtle">
              Admin Panel
            </p>
          </div>
        </div>

        <nav aria-label="Admin navigation" className="space-y-1">
          {ADMIN_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onNavigate}
                className={sidebarLinkClass}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-border pt-3">
        <Link
          to="/"
          onClick={onNavigate}
          className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-ink-muted hover:bg-surface-muted hover:text-ink transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to Storefront
        </Link>
      </div>
    </div>
  );
}

export function AdminLayout() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  return (
    <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:gap-6">
      {/* Mobile admin header bar (360px+) */}
      <div className="flex items-center justify-between rounded-xl border border-border bg-surface px-3.5 py-2.5 shadow-card lg:hidden">
        <div className="flex min-w-0 items-center gap-2">
          <img
            src="/brand/logo-mark.png"
            alt=""
            className="h-7 w-7 shrink-0 rounded-md object-contain"
          />
          <span className="truncate text-sm font-bold text-navy">{BRAND_NAME}</span>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setMobileNavOpen(true)}
          aria-label="Open admin menu"
        >
          <Menu className="h-4 w-4" aria-hidden="true" />
          Menu
        </Button>
      </div>

      {/* Desktop sidebar */}
      <aside className="hidden lg:block lg:w-60 lg:shrink-0 rounded-xl border border-border bg-surface p-4 shadow-card">
        <SidebarContent />
      </aside>

      {/* Mobile drawer */}
      <Drawer
        isOpen={mobileNavOpen}
        onClose={() => setMobileNavOpen(false)}
        title="Admin Navigation"
        side="left"
        maxWidthClass="max-w-xs"
      >
        <SidebarContent onNavigate={() => setMobileNavOpen(false)} />
      </Drawer>

      {/* Main admin content */}
      <div className="min-w-0 flex-1">
        <Outlet />
      </div>
    </div>
  );
}
