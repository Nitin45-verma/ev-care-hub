import { lazy, Suspense } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "framer-motion";
import { Loader2 } from "lucide-react";
import { AuthProvider } from "./context/AuthContext";
import { ToastProvider } from "./components/ui";
import { AppLayout } from "./components/layout/AppLayout";
import { ProtectedRoute } from "./routes/ProtectedRoute";
import { AdminRoute } from "./routes/AdminRoute";

const HomePage = lazy(() =>
  import("./pages/HomePage").then((m) => ({ default: m.HomePage }))
);
const ScootersPage = lazy(() =>
  import("./pages/ScootersPage").then((m) => ({ default: m.ScootersPage }))
);
const ScooterDetailPage = lazy(() =>
  import("./pages/ScooterDetailPage").then((m) => ({
    default: m.ScooterDetailPage,
  }))
);
const PartsPage = lazy(() =>
  import("./pages/PartsPage").then((m) => ({ default: m.PartsPage }))
);
const PartDetailPage = lazy(() =>
  import("./pages/PartDetailPage").then((m) => ({ default: m.PartDetailPage }))
);
const CartPage = lazy(() =>
  import("./pages/CartPage").then((m) => ({ default: m.CartPage }))
);
const AppointmentsPage = lazy(() =>
  import("./pages/AppointmentsPage").then((m) => ({
    default: m.AppointmentsPage,
  }))
);
const LoginPage = lazy(() =>
  import("./pages/LoginPage").then((m) => ({ default: m.LoginPage }))
);
const RegisterPage = lazy(() =>
  import("./pages/RegisterPage").then((m) => ({ default: m.RegisterPage }))
);
const AccountPage = lazy(() =>
  import("./pages/AccountPage").then((m) => ({ default: m.AccountPage }))
);
const OrderDetailPage = lazy(() =>
  import("./pages/OrderDetailPage").then((m) => ({
    default: m.OrderDetailPage,
  }))
);
const AdminLayout = lazy(() =>
  import("./components/admin/AdminLayout").then((m) => ({
    default: m.AdminLayout,
  }))
);
const AdminDashboardPage = lazy(() =>
  import("./pages/AdminDashboardPage").then((m) => ({
    default: m.AdminDashboardPage,
  }))
);
const AdminBookingsPage = lazy(() =>
  import("./pages/AdminBookingsPage").then((m) => ({
    default: m.AdminBookingsPage,
  }))
);
const AdminOrdersPage = lazy(() =>
  import("./pages/AdminOrdersPage").then((m) => ({
    default: m.AdminOrdersPage,
  }))
);
const AdminPartsPage = lazy(() =>
  import("./pages/AdminPartsPage").then((m) => ({ default: m.AdminPartsPage }))
);
const AdminScootersPage = lazy(() =>
  import("./pages/AdminScootersPage").then((m) => ({
    default: m.AdminScootersPage,
  }))
);
const AdminEnquiriesPage = lazy(() =>
  import("./pages/AdminEnquiriesPage").then((m) => ({
    default: m.AdminEnquiriesPage,
  }))
);
const AdminSettingsPage = lazy(() =>
  import("./pages/AdminSettingsPage").then((m) => ({
    default: m.AdminSettingsPage,
  }))
);
const NotFoundPage = lazy(() =>
  import("./pages/NotFoundPage").then((m) => ({ default: m.NotFoundPage }))
);
const ContactPage = lazy(() =>
  import("./pages/ContactPage").then((m) => ({ default: m.ContactPage }))
);

function RouteFallback() {
  return (
    <div
      className="flex min-h-[40vh] items-center justify-center"
      role="status"
      aria-label="Loading page"
    >
      <Loader2
        className="h-7 w-7 animate-spin text-brand-600"
        aria-hidden="true"
      />
    </div>
  );
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <AuthProvider>
            <BrowserRouter>
              <Suspense fallback={<RouteFallback />}>
                <Routes>
                  <Route element={<AppLayout />}>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/register" element={<RegisterPage />} />
                    <Route path="/scooters" element={<ScootersPage />} />
                    <Route path="/scooters/:slug" element={<ScooterDetailPage />} />
                    <Route path="/parts" element={<PartsPage />} />
                    <Route path="/parts/:slug" element={<PartDetailPage />} />
                    <Route path="/cart" element={<CartPage />} />
                    <Route path="/contact" element={<ContactPage />} />
                    <Route element={<ProtectedRoute />}>
                      <Route path="/appointments" element={<AppointmentsPage />} />
                      <Route path="/account" element={<AccountPage />} />
                      <Route path="/account/orders/:id" element={<OrderDetailPage />} />
                    </Route>

                    <Route element={<AdminRoute />}>
                      <Route element={<AdminLayout />}>
                        <Route path="/admin" element={<AdminDashboardPage />} />
                        <Route path="/admin/bookings" element={<AdminBookingsPage />} />
                        <Route path="/admin/orders" element={<AdminOrdersPage />} />
                        <Route path="/admin/parts" element={<AdminPartsPage />} />
                        <Route path="/admin/scooters" element={<AdminScootersPage />} />
                        <Route path="/admin/enquiries" element={<AdminEnquiriesPage />} />
                        <Route path="/admin/settings" element={<AdminSettingsPage />} />
                      </Route>
                    </Route>

                    <Route path="*" element={<NotFoundPage />} />
                  </Route>
                </Routes>
              </Suspense>
            </BrowserRouter>
          </AuthProvider>
        </ToastProvider>
      </QueryClientProvider>
    </MotionConfig>
  );
}

export default App;
