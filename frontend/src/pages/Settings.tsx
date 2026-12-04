import { LogOut, Moon, Sun } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuthStore } from "@/store/authStore";
import { useThemeStore } from "@/store/themeStore";
import { useLogout } from "@/hooks/useLogout";
import { cn } from "@/lib/utils";

/** Only what the backend supports: no profile editing or password change endpoints exist yet. */
export default function Settings() {
  const user = useAuthStore((s) => s.user);
  const { theme, toggle } = useThemeStore();
  const logout = useLogout();

  return (
    <>
      <PageHeader title="Settings" description="Your account and app preferences." />
      <div className="flex max-w-2xl flex-col gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Account</CardTitle>
            <CardDescription>You are signed in with this email.</CardDescription>
          </CardHeader>
          <CardContent className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-full bg-accent/15 font-semibold uppercase text-accent">
                {user?.email.charAt(0)}
              </span>
              <span className="font-medium">{user?.email}</span>
            </div>
            <Button variant="secondary" onClick={logout}>
              <LogOut /> Log out
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Appearance</CardTitle>
            <CardDescription>Choose how DocuMind looks on this device.</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-3">
            {(["dark", "light"] as const).map((option) => (
              <button
                key={option}
                onClick={() => theme !== option && toggle()}
                className={cn(
                  "flex items-center gap-3 rounded-lg border p-4 text-left transition-colors",
                  theme === option ? "border-accent bg-accent/10" : "border-border hover:bg-surface-2",
                )}
                aria-pressed={theme === option}
              >
                {option === "dark" ? <Moon className="size-4" /> : <Sun className="size-4" />}
                <span className="font-medium capitalize">{option}</span>
              </button>
            ))}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
