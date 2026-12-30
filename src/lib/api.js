import axios from "axios";
import { getCookie } from "./cookies";

/**
 * In-memory access token store. Never persisted to localStorage or sessionStorage.
 */
let accessToken = null;
let refreshPromise = null;
let authHandlers = {
  onTokenRefreshed: null,
  onAuthFailure: null,
};

export function getAccessToken() {
  return accessToken;
}

export function setAccessToken(token) {
  accessToken = token || null;
}

export function clearAccessToken() {
  accessToken = null;
}

export function setAuthHandlers(handlers) {
  authHandlers = { ...authHandlers, ...handlers };
}

export const api = axios.create({
  baseURL: "/api",
  withCredentials: true,
  timeout: 15000,
  headers: {
    Accept: "application/json",
  },
});

/**
 * Perform a single-flight POST /api/auth/refresh using the HttpOnly refreshToken cookie
 * and the readable csrfToken cookie sent via X-CSRF-Token.
 */
export async function refreshSessionSingleFlight() {
  if (!refreshPromise) {
    const csrfToken = getCookie("csrfToken");
    refreshPromise = api
      .post(
        "/auth/refresh",
        {},
        {
          headers: csrfToken ? { "X-CSRF-Token": csrfToken } : {},
          _skipAuthRefresh: true,
        }
      )
      .then((res) => {
        const payload = res.data?.data;
        if (!payload?.accessToken) {
          throw new Error("Missing access token in refresh response");
        }
        setAccessToken(payload.accessToken);
        authHandlers.onTokenRefreshed?.(payload);
        return payload;
      })
      .catch((err) => {
        clearAccessToken();
        throw err;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}

api.interceptors.request.use((config) => {
  if (accessToken && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }

  const csrfToken = getCookie("csrfToken");
  if (csrfToken && !config.headers["X-CSRF-Token"]) {
    config.headers["X-CSRF-Token"] = csrfToken;
  }

  return config;
});

const AUTH_BYPASS_PATHS = [
  "/auth/login",
  "/auth/register",
  "/auth/refresh",
  "/auth/logout",
];

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;
    const requestUrl = originalRequest?.url || "";

    const isAuthBypass =
      originalRequest?._skipAuthRefresh ||
      AUTH_BYPASS_PATHS.some((path) => requestUrl.includes(path));

    if (status === 401 && originalRequest && !originalRequest._retry && !isAuthBypass) {
      originalRequest._retry = true;
      try {
        const payload = await refreshSessionSingleFlight();
        originalRequest.headers = originalRequest.headers || {};
        originalRequest.headers.Authorization = `Bearer ${payload.accessToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        authHandlers.onAuthFailure?.();
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export function getApiErrorCode(error) {
  return error?.response?.data?.error?.code || null;
}

export function getApiErrorMessage(error, fallback = "Something went wrong. Please try again.") {
  return (
    error?.response?.data?.error?.message ||
    error?.message ||
    fallback
  );
}
