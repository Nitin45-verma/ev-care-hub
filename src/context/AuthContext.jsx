import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  api,
  clearAccessToken,
  refreshSessionSingleFlight,
  setAccessToken,
  setAuthHandlers,
} from "../lib/api";
import { getCookie } from "../lib/cookies";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [isBootstrapping, setIsBootstrapping] = useState(true);

  useEffect(() => {
    setAuthHandlers({
      onTokenRefreshed: (payload) => {
        if (payload?.user) {
          setUser(payload.user);
        }
      },
      onAuthFailure: () => {
        clearAccessToken();
        setUser(null);
        queryClient.clear();
      },
    });
  }, [queryClient]);

  useEffect(() => {
    let active = true;

    async function bootstrap() {
      // Only attempt refresh on page load if the readable csrfToken cookie exists.
      // Guests without a session skip an unnecessary 401 round-trip.
      const csrfToken = getCookie("csrfToken");
      if (!csrfToken) {
        if (active) setIsBootstrapping(false);
        return;
      }

      try {
        const payload = await refreshSessionSingleFlight();
        if (active && payload?.user) {
          setUser(payload.user);
        }
      } catch {
        if (active) {
          clearAccessToken();
          setUser(null);
        }
      } finally {
        if (active) setIsBootstrapping(false);
      }
    }

    bootstrap();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async ({ email, password }) => {
    const res = await api.post("/auth/login", { email, password });
    const payload = res.data?.data;
    setAccessToken(payload.accessToken);
    setUser(payload.user);
    return payload.user;
  }, []);

  const register = useCallback(async ({ name, email, phone, password }) => {
    const res = await api.post("/auth/register", {
      name,
      email,
      phone,
      password,
    });
    const payload = res.data?.data;
    setAccessToken(payload.accessToken);
    setUser(payload.user);
    return payload.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post("/auth/logout");
    } finally {
      clearAccessToken();
      setUser(null);
      queryClient.clear();
    }
  }, [queryClient]);

  const refreshUser = useCallback(async () => {
    const res = await api.get("/auth/me");
    const nextUser = res.data?.data?.user ?? null;
    setUser(nextUser);
    return nextUser;
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isAdmin: user?.role === "admin",
      isBootstrapping,
      login,
      register,
      logout,
      refreshUser,
    }),
    [user, isBootstrapping, login, register, logout, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
