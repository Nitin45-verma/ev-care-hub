import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { BRAND_NAME } from "../../lib/shop";
import { getPageTransitionVariants } from "../../lib/motion";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";
import { FloatingEnquiryButton } from "../enquiry/FloatingEnquiryButton";

function getPageTitle(pathname) {
  if (pathname === "/") {
    return `${BRAND_NAME} — Electric Two-Wheeler Showroom & Service Center`;
  }
  if (pathname === "/scooters") return `Electric Scooters | ${BRAND_NAME}`;
  if (pathname.startsWith("/scooters/")) return `Scooter Details | ${BRAND_NAME}`;
  if (pathname === "/parts") return `Parts Store | ${BRAND_NAME}`;
  if (pathname.startsWith("/parts/")) return `Part Details | ${BRAND_NAME}`;
  if (pathname === "/cart") return `Cart & Checkout | ${BRAND_NAME}`;
  if (pathname === "/contact") return `Contact & Enquiry | ${BRAND_NAME}`;
  if (pathname === "/appointments") return `Book Service | ${BRAND_NAME}`;
  if (pathname === "/login") return `Sign In | ${BRAND_NAME}`;
  if (pathname === "/register") return `Create Account | ${BRAND_NAME}`;
  if (pathname === "/account") return `My Account | ${BRAND_NAME}`;
  if (pathname.startsWith("/account/orders/")) return `Order Invoice | ${BRAND_NAME}`;
  if (pathname === "/admin") return `Admin Dashboard | ${BRAND_NAME}`;
  if (pathname === "/admin/bookings") return `Bookings & Bays | Admin | ${BRAND_NAME}`;
  if (pathname === "/admin/orders") return `Orders & Payments | Admin | ${BRAND_NAME}`;
  if (pathname === "/admin/parts") return `Parts Inventory | Admin | ${BRAND_NAME}`;
  if (pathname === "/admin/scooters") return `Scooters Showroom | Admin | ${BRAND_NAME}`;
  if (pathname === "/admin/enquiries") return `Test Rides & Enquiries | Admin | ${BRAND_NAME}`;
  if (pathname === "/admin/settings") return `Settings CMS | Admin | ${BRAND_NAME}`;
  return BRAND_NAME;
}

export function AppLayout() {
  const { pathname } = useLocation();
  const prefersReducedMotion = useReducedMotion();
  const pageVariants = getPageTransitionVariants(prefersReducedMotion);

  useEffect(() => {
    document.title = getPageTitle(pathname);
  }, [pathname]);

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-6 pb-24 sm:px-6 sm:pt-8 sm:pb-24 print:max-w-none print:p-0">
        <motion.div
          key={pathname}
          variants={pageVariants}
          initial="initial"
          animate="animate"
        >
          <Outlet />
        </motion.div>
      </main>
      <Footer />
      <FloatingEnquiryButton />
    </div>
  );
}
