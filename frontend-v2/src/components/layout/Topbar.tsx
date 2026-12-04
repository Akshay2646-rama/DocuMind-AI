import { useLocation, useNavigate } from "react-router-dom";
import { LogOut, Menu, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ThemeToggle } from "./ThemeToggle";
import { NAV_ITEMS } from "./navItems";
import { useAuthStore } from "@/store/authStore";
import { useLogout } from "@/hooks/useLogout";

/** Finds the nav label for the current URL, e.g. /app/documents -> "My Documents". */
function usePageTitle() {
  const { pathname } = useLocation();
  const match = [...NAV_ITEMS]
    .sort((a, b) => b.to.length - a.to.length)
    .find((item) => (item.end ? pathname === item.to : pathname.startsWith(item.to)));
  return match?.label ?? "DocuMind AI";
}

export function Topbar({ onOpenMenu }: { onOpenMenu: () => void }) {
  const title = usePageTitle();
  const email = useAuthStore((s) => s.user?.email ?? "");
  const logout = useLogout();
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-background/80 px-4 backdrop-blur-lg md:px-6">
      <Button variant="ghost" size="icon" className="md:hidden" onClick={onOpenMenu} aria-label="Open menu">
        <Menu />
      </Button>
      <h1 className="text-sm font-semibold">{title}</h1>

      <div className="ml-auto flex items-center gap-1">
        <ThemeToggle />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              className="ml-1 flex size-8 items-center justify-center rounded-full bg-accent/15 text-xs font-semibold uppercase text-accent ring-accent/40 hover:ring-2 focus-visible:outline-none focus-visible:ring-2"
              aria-label="Account menu"
            >
              {email.charAt(0) || "?"}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>
              Signed in as
              <div className="truncate text-sm font-medium text-foreground">{email}</div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => navigate("/app/settings")}>
              <Settings /> Settings
            </DropdownMenuItem>
            <DropdownMenuItem destructive onSelect={logout}>
              <LogOut /> Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
