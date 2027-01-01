import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import {
  Bike,
  Home,
  LogOut,
  MapPin,
  Menu,
  Package,
  ShieldCheck,
  ShoppingCart,
  User,
  Wrench,
} from "lucide-react";
import { BRAND_NAME } from "../../lib/shop";
import { EASE_OUT } from "../../lib/motion";
import { useAuth } from "../../context/AuthContext";
import { useCart } from "../../lib/cart";
import { Badge, Button, Drawer, useToast } from "../ui";

const NAV_ITEMS = [
  { to: "/", label: "Home", icon: Home, end: true },
  { to: "/scooters", label: "Scooters", icon: Bike },
  { to: "/parts", label: "Parts", icon: Package },
  { to: "/appointments", label: "Book Service", icon: Wrench },
];

function DesktopNavItem({ to, label, end, icon: Icon, showIcon = false }) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        [
          "relative inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-[15px] font-semibold transition-colors whitespace-nowrap",
          isActive ? "text-navy" : "text-ink-muted hover:text-navy",
        ].join(" ")
      }
    >
      {({ isActive }) => (
        <>
          {showIcon && Icon ? (
            <Icon className="h-4 w-4 text-brand-600" aria-hidden="true" />
          ) : null}
          <span>{label}</span>
          {isActive ? (
            <motion.span
              layoutId="navbar-active-underline"
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : { duration: 0.24, ease: EASE_OUT }
              }
              className="absolute inset-x-2 bottom-0.5 h-0.5 rounded-full bg-accent"
            />
          ) : null}
        </>
      )}
    </NavLink>
  );
}

export function Navbar() {
  const { user, isAuthenticated, isAdmin, isBootstrapping, logout } = useAuth();
  const { itemCount } = useCart();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 12);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleContactClick = (e) => {
    e.preventDefault();
    setMobileOpen(false);
    if (location.pathname === "/") {
      const el = document.getElementById("visit-us");
      if (el) {
        el.scrollIntoView({ behavior: "smooth" });
        return;
      }
    }
    navigate("/#visit-us");
  };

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
    <header
      className={[
        "sticky top-0 z-40 border-b border-border bg-surface transition-all duration-200 print:hidden",
        isScrolled
          ? "shadow-[var(--shadow-nav)]"
          : "shadow-[0_4px_16px_-4px_rgba(0,24,80,0.06)]",
      ].join(" ")}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:h-20 sm:px-6">
        <Link
          to="/"
          className="flex min-w-0 items-center gap-2.5 rounded-xl text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
        >
          <img
            src="/brand/logo-mark.png"
            alt={`${BRAND_NAME} logo`}
            className="h-9 w-9 shrink-0 rounded-xl object-contain sm:h-11 sm:w-11"
          />
          <span className="truncate font-display text-sm font-bold tracking-tight text-navy sm:text-base">
            {BRAND_NAME}
          </span>
        </Link>

        <nav aria-label="Primary" className="hidden lg:flex items-center gap-3">
          {NAV_ITEMS.map((item) => (
            <DesktopNavItem
              key={item.to}
              to={item.to}
              label={item.label}
              end={item.end}
            />
          ))}
          <a
            href="/#visit-us"
            onClick={handleContactClick}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-[15px] font-semibold text-ink-muted transition-colors hover:text-navy whitespace-nowrap"
          >
            Contact
          </a>
          {isAuthenticated ? (
            <DesktopNavItem to="/account" label="Account" />
          ) : null}
          {isAdmin ? (
            <DesktopNavItem
              to="/admin"
              label="Admin"
              icon={ShieldCheck}
              showIcon
            />
          ) : null}
        </nav>

        <div className="hidden lg:flex items-center gap-2.5 shrink-0">
          <NavLink
            to="/cart"
            aria-label={`Cart with ${itemCount} items`}
            className={({ isActive }) =>
              [
                "inline-flex h-10 items-center gap-2 rounded-xl border px-3.5 text-sm font-semibold transition-colors",
                isActive
                  ? "border-brand-600 bg-surface-tint text-navy"
                  : "border-border bg-surface text-navy hover:bg-surface-tint",
              ].join(" ")
            }
          >
            <ShoppingCart className="h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
            <span>Cart</span>
            <span className="inline-flex h-5 min-w-6 items-center justify-center rounded-full bg-accent px-1.5 text-xs font-bold leading-none text-navy tabular-nums">
              {itemCount}
            </span>
          </NavLink>

          {isBootstrapping ? (
            <div className="h-10 w-28 animate-pulse rounded-xl bg-surface-muted" />
          ) : isAuthenticated ? (
            <div className="flex items-center gap-2">
              <Link
                to="/account"
                className="flex h-10 items-center gap-2 rounded-xl border border-border bg-canvas px-3 text-sm text-navy transition-colors hover:bg-surface-muted"
              >
                <User className="h-4 w-4 text-brand-600" aria-hidden="true" />
                <span className="max-w-[120px] truncate font-semibold">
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
                <Button variant="secondary" size="md">
                  <User className="h-4 w-4" aria-hidden="true" />
                  Login
                </Button>
              </Link>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 lg:hidden shrink-0">
          <Link
            to="/cart"
            aria-label={`Cart with ${itemCount} items`}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-border bg-surface px-2.5 text-xs font-semibold text-navy hover:bg-surface-tint"
          >
            <ShoppingCart className="h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
            <span className="hidden xs:inline">Cart</span>
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1.5 text-[11px] font-bold leading-none text-navy tabular-nums">
              {itemCount}
            </span>
          </Link>

          {!isBootstrapping && !isAuthenticated ? (
            <Link to="/login">
              <Button variant="secondary" size="sm" className="!h-10 !px-3">
                Login
              </Button>
            </Link>
          ) : null}

          <Button
            variant="outline"
            size="sm"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
            className="!h-10 !w-10 !px-0 shrink-0"
          >
            <Menu className="h-5 w-5" />
          </Button>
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
                      "flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors",
                      isActive
                        ? "bg-surface-tint text-navy"
                        : "text-ink-muted hover:bg-surface-muted hover:text-navy",
                    ].join(" ")
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {item.label}
                </NavLink>
              );
            })}

            <a
              href="/#visit-us"
              onClick={handleContactClick}
              className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-ink-muted transition-colors hover:bg-surface-muted hover:text-navy"
            >
              <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
              Contact
            </a>

            <NavLink
              to="/cart"
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                [
                  "flex items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors",
                  isActive
                    ? "bg-surface-tint text-navy"
                    : "text-ink-muted hover:bg-surface-muted hover:text-navy",
                ].join(" ")
              }
            >
              <span className="flex items-center gap-2.5">
                <ShoppingCart className="h-4 w-4 shrink-0" aria-hidden="true" />
                Cart
              </span>
              <Badge variant="accent">{itemCount}</Badge>
            </NavLink>

            {isAuthenticated ? (
              <NavLink
                to="/account"
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  [
                    "flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors",
                    isActive
                      ? "bg-surface-tint text-navy"
                      : "text-ink-muted hover:bg-surface-muted hover:text-navy",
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
                    "flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors",
                    isActive
                      ? "bg-surface-tint text-navy"
                      : "text-ink-muted hover:bg-surface-muted hover:text-navy",
                  ].join(" ")
                }
              >
                <ShieldCheck className="h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
                Admin Panel
              </NavLink>
            ) : null}
          </div>

          <div className="border-t border-border pt-4">
            {isAuthenticated ? (
              <div className="space-y-3">
                <div className="rounded-xl bg-canvas p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-semibold text-navy">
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
