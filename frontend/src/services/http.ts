import axios from "axios";
import { toApiError } from "@/lib/errors";
import { useAuthStore } from "@/store/authStore";

export const API_URL = import.meta.env.VITE_API_URL ?? "http://127.0.0.1:8000";

/** The one Axios instance every service uses. */
export const http = axios.create({ baseURL: API_URL, timeout: 120_000 });

// Before each request: attach "Authorization: Bearer <token>" if logged in.
http.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// After each response: on 401 with a token, the token expired, so log out
// (ProtectedRoute then sends the user to /login). Every error becomes an ApiError.
http.interceptors.response.use(
  (response) => response,
  (error) => {
    const apiError = toApiError(error);
    const hadToken = Boolean(error?.config?.headers?.Authorization);
    if (apiError.status === 401 && hadToken) {
      useAuthStore.getState().logout();
    }
    return Promise.reject(apiError);
  },
);
