import { BrowserRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "framer-motion";
import { AuthProvider } from "./context/AuthContext";
import { ToastProvider } from "./components/ui";
import { AppLayout } from "./components/layout/AppLayout";
import { ProtectedRoute } from "./routes/ProtectedRoute";
import { AdminRoute } from "./routes/AdminRoute";
import { HomePage } from "./pages/HomePage";
import { PartsPage } from "./pages/PartsPage";
import { PartDetailPage } from "./pages/PartDetailPage";
import { CartPage } from "./pages/CartPage";
import { AppointmentsPage } from "./pages/AppointmentsPage";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";
import { AccountPage } from "./pages/AccountPage";
import { OrderDetailPage } from "./pages/OrderDetailPage";
import { AdminDashboardPage } from "./pages/AdminDashboardPage";
import { AdminBookingsPage } from "./pages/AdminBookingsPage";
import { AdminOrdersPage } from "./pages/AdminOrdersPage";
import { AdminPartsPage } from "./pages/AdminPartsPage";
import { AdminSettingsPage } from "./pages/AdminSettingsPage";
import { AdminLayout } from "./components/admin/AdminLayout";
import { NotFoundPage } from "./pages/NotFoundPage";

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
              <Routes>
                <Route element={<AppLayout />}>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="/parts" element={<PartsPage />} />
                  <Route path="/parts/:slug" element={<PartDetailPage />} />
                  <Route path="/cart" element={<CartPage />} />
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
                      <Route path="/admin/settings" element={<AdminSettingsPage />} />
                    </Route>
                  </Route>

                  <Route path="*" element={<NotFoundPage />} />
                </Route>
              </Routes>
            </BrowserRouter>
          </AuthProvider>
        </ToastProvider>
      </QueryClientProvider>
    </MotionConfig>
  );
}

export default App;
