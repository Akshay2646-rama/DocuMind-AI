import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { LogOut, Construction } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Logo } from "@/components/ui/logo";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { useAuthStore } from "@/store/authStore";

/**
 * Temporary page for Phase F1, proving login + protected routes work.
 * Phase F2 replaces it with the full dashboard (sidebar, overview, documents).
 */
export default function AppHome() {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    queryClient.clear(); // forget the previous user's cached data
    navigate("/login", { replace: true });
  }

  return (
    <div className="min-h-screen">
      <header className="flex items-center justify-between border-b border-border px-6 py-4">
        <Logo />
        <div className="flex items-center gap-2">
          <span className="hidden text-muted sm:inline">{user?.email}</span>
          <ThemeToggle />
          <Button variant="secondary" size="sm" onClick={handleLogout}>
            <LogOut /> Log out
          </Button>
        </div>
      </header>
      <main className="container py-16">
        <Card className="mx-auto max-w-lg">
          <CardHeader>
            <Construction className="mb-2 size-6 text-accent" />
            <CardTitle>You are logged in</CardTitle>
            <CardDescription>
              Signed in as <span className="text-foreground">{user?.email}</span>. The dashboard, documents and AI
              Workspace arrive in the next phases.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-muted">
            This page is protected: open it in a private window and you will be sent to the login page.
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
