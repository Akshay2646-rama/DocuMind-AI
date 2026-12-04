import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { WifiOff } from "lucide-react";
import { authService } from "@/services/authService";
import { useAuthStore } from "@/store/authStore";
import { FullPageSpinner } from "@/components/layout/FullPageSpinner";
import { Button } from "@/components/ui/button";
import type { ApiError } from "@/lib/errors";

/**
 * Guards every /app route.
 * 1. No token -> go to /login (and remember where the user wanted to go).
 * 2. Token -> ask the backend GET /auth/me if it is still valid.
 *    A 401 makes the Axios interceptor log out, which brings us back to case 1.
 */
export function ProtectedRoute() {
  const token = useAuthStore((s) => s.token);
  const setUser = useAuthStore((s) => s.setUser);
  const location = useLocation();

  const me = useQuery({
    queryKey: ["me", token],
    queryFn: async () => {
      const user = await authService.me();
      setUser(user);
      return user;
    },
    enabled: Boolean(token),
    staleTime: 5 * 60_000,
  });

  if (!token) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (me.isPending) return <FullPageSpinner label="Checking your session" />;

  if (me.isError) {
    const error = me.error as ApiError;
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
        <WifiOff className="size-8 text-muted" />
        <p className="max-w-sm text-muted">{error.message}</p>
        <Button variant="secondary" onClick={() => me.refetch()}>
          Try again
        </Button>
      </div>
    );
  }

  return <Outlet />;
}

/** Login and register pages: if already logged in, skip straight to the app. */
export function PublicOnlyRoute() {
  const token = useAuthStore((s) => s.token);
  if (token) return <Navigate to="/app" replace />;
  return <Outlet />;
}
