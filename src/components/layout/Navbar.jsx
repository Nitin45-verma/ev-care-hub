import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  Menu,
  Zap,
  User,
  ShieldCheck,
  LogOut,
  Wrench,
  Package,
  Home,
  ShoppingCart,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useCart } from "../../lib/cart";
import { Badge, Button, Drawer, useToast } from "../ui";

const NAV_ITEMS = [
  { to: "/", label: "Home", icon: Home, end: true },
  { to: "/parts", label: "Parts Store", icon: Package },
  { to: "/appointments", label: "Book Service", icon: Wrench },
];

function navLinkClass({ isActive }) {
  return [
    "inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
    isActive
      ? "bg-brand-50 text-brand-700"
      : "text-ink-muted hover:bg-surface-muted hover:text-ink",
  ].join(" ");
}

export function Navbar() {
  const { user, isAuthenticated, isAdmin, isBootstrapping, logout } = useAuth();
  const { itemCount } = useCart();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
      setMobileOpen(false);
      toast({
        title: "Signed out",
        description: "Your session has been closed.",
        variant: "info",
      });
      navigate("/login");
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur print:hidden">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4">
        <Link
          to="/"
          className="flex min-w-0 items-center gap-2 text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded-lg"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-600 text-white shadow-sm">
            <Zap className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="truncate text-sm font-bold tracking-tight sm:text-base">
            EV Care &amp; Parts Hub
          </span>
        </Link>

        <nav aria-label="Primary" className="hidden md:flex items-center gap-1">
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={navLinkClass}>
              {item.label}
            </NavLink>
          ))}
          {isAuthenticated ? (
            <NavLink to="/account" className={navLinkClass}>
              Account
            </NavLink>
          ) : null}
          {isAdmin ? (
            <NavLink to="/admin" className={navLinkClass}>
              <ShieldCheck className="h-4 w-4 text-brand-600" aria-hidden="true" />
              Admin
            </NavLink>
          ) : null}
        </nav>

        <div className="hidden md:flex items-center gap-2">
          <NavLink
            to="/cart"
            aria-label={`Cart with ${itemCount} items`}
            className={({ isActive }) =>
              [
                "relative inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors",
                isActive
                  ? "border-brand-300 bg-brand-50 text-brand-700"
                  : "border-border bg-surface text-ink hover:bg-surface-muted",
              ].join(" ")
            }
          >
            <ShoppingCart className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Cart</span>
            {itemCount > 0 ? (
              <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-brand-600 px-1.5 py-0.5 text-[11px] font-bold leading-none text-white">
                {itemCount}
              </span>
            ) : null}
          </NavLink>

          {isBootstrapping ? (
            <div className="h-9 w-28 animate-pulse rounded-lg bg-surface-muted" />
          ) : isAuthenticated ? (
            <div className="flex items-center gap-2">
              <Link
                to="/account"
                className="flex items-center gap-2 rounded-lg border border-border bg-canvas px-3 py-1.5 text-sm text-ink hover:bg-surface-muted transition-colors"
              >
                <User className="h-4 w-4 text-brand-600" aria-hidden="true" />
                <span className="max-w-[120px] truncate font-medium">
                  {user?.name || "Account"}
                </span>
                {isAdmin ? <Badge variant="brand">Admin</Badge> : null}
              </Link>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                isLoading={isLoggingOut}
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Logout
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link to="/login">
                <Button variant="ghost" size="sm">
                  Sign in
                </Button>
              </Link>
              <Link to="/register">
                <Button variant="primary" size="sm">
                  Register
                </Button>
              </Link>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <Link
            to="/cart"
            aria-label={`Cart with ${itemCount} items`}
            className="relative inline-flex h-10 items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 text-sm font-medium text-ink hover:bg-surface-muted"
          >
            <ShoppingCart className="h-4 w-4 shrink-0" aria-hidden="true" />
            {itemCount > 0 ? (
              <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-brand-600 px-1.5 py-0.5 text-[11px] font-bold leading-none text-white">
                {itemCount}
              </span>
            ) : null}
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-ink hover:bg-surface-muted cursor-pointer"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </div>

      <Drawer
        isOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
        title="Menu"
        side="right"
      >
        <div className="flex h-full flex-col justify-between gap-6">
          <div className="space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    [
                      "flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                      isActive
                        ? "bg-brand-50 text-brand-700"
                        : "text-ink-muted hover:bg-surface-muted hover:text-ink",
                    ].join(" ")
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {item.label}
                </NavLink>
              );
            })}

            <NavLink
              to="/cart"
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                [
                  "flex items-center justify-between gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-brand-50 text-brand-700"
                    : "text-ink-muted hover:bg-surface-muted hover:text-ink",
                ].join(" ")
              }
            >
              <span className="flex items-center gap-2.5">
                <ShoppingCart className="h-4 w-4 shrink-0" aria-hidden="true" />
                Cart
              </span>
              {itemCount > 0 ? (
                <Badge variant="brand">{itemCount}</Badge>
              ) : null}
            </NavLink>

            {isAuthenticated ? (
              <NavLink
                to="/account"
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  [
                    "flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-brand-50 text-brand-700"
                      : "text-ink-muted hover:bg-surface-muted hover:text-ink",
                  ].join(" ")
                }
              >
                <User className="h-4 w-4 shrink-0" aria-hidden="true" />
                My Account
              </NavLink>
            ) : null}

            {isAdmin ? (
              <NavLink
                to="/admin"
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  [
                    "flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-brand-50 text-brand-700"
                      : "text-ink-muted hover:bg-surface-muted hover:text-ink",
                  ].join(" ")
                }
              >
                <ShieldCheck className="h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
                Admin Panel
              </NavLink>
            ) : null}
          </div>

          <div className="border-t border-border pt-4">
            <NavLink
              to="/cart"
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                [
                  "flex items-center justify-between gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-brand-50 text-brand-700"
                    : "text-ink-muted hover:bg-surface-muted hover:text-ink",
                ].join(" ")
              }
            >
              <span className="flex items-center gap-2.5">
                <ShoppingCart className="h-4 w-4 shrink-0" aria-hidden="true" />
                Cart
              </span>
              {itemCount > 0 ? (
                <Badge variant="brand">{itemCount}</Badge>
              ) : null}
            </NavLink>

            {isAuthenticated ? (
              <div className="space-y-3">
                <div className="rounded-lg bg-canvas p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-semibold text-ink">
                      {user?.name}
                    </p>
                    <Badge variant={isAdmin ? "brand" : "neutral"}>
                      {user?.role}
                    </Badge>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-ink-subtle">
                    {user?.email}
                  </p>
                </div>
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={handleLogout}
                  isLoading={isLoggingOut}
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Sign out
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link to="/login" onClick={() => setMobileOpen(false)}>
                  <Button variant="outline" className="w-full">
                    Sign in
                  </Button>
                </Link>
                <Link to="/register" onClick={() => setMobileOpen(false)}>
                  <Button variant="primary" className="w-full">
                    Register
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      </Drawer>
    </header>
  );
}
