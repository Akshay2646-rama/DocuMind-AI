import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { useUiStore } from "@/store/uiStore";
import { cn } from "@/lib/utils";

/**
 * The frame around every logged-in page:
 * desktop = fixed sidebar (collapsible) + top bar; mobile = sidebar in a slide-out drawer.
 */
export function AppShell() {
  const { sidebarCollapsed, toggleSidebar } = useUiStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  // The AI Workspace uses the whole screen width, with no page padding.
  const fullBleed = /^\/app\/workspace\/[^/]+/.test(location.pathname);

  return (
    <div className="min-h-screen">
      {/* Desktop sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 hidden border-r border-border bg-surface transition-[width] duration-200 md:block",
          sidebarCollapsed ? "w-16" : "w-60",
        )}
      >
        <Sidebar collapsed={sidebarCollapsed} onToggle={toggleSidebar} />
      </aside>

      {/* Mobile drawer */}
      <DialogPrimitive.Root open={mobileOpen} onOpenChange={setMobileOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm animate-fade-in md:hidden" />
          <DialogPrimitive.Content className="fixed inset-y-0 left-0 z-50 w-64 border-r border-border bg-surface animate-fade-in md:hidden">
            <DialogPrimitive.Title className="sr-only">Navigation</DialogPrimitive.Title>
            <DialogPrimitive.Description className="sr-only">Main navigation links</DialogPrimitive.Description>
            <Sidebar onNavigate={() => setMobileOpen(false)} />
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>

      <div className={cn("transition-[padding] duration-200", sidebarCollapsed ? "md:pl-16" : "md:pl-60")}>
        <Topbar onOpenMenu={() => setMobileOpen(true)} />
        {/* key = path, so each page fades in. No exit animation: it would keep a second
            copy of the new page mounted for a moment and lose state like uploads. */}
        <motion.main
          key={location.pathname}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.15, ease: "easeOut" }}
          className={fullBleed ? "w-full" : "mx-auto w-full max-w-6xl px-4 py-6 md:px-6 md:py-8"}
        >
          <Outlet />
        </motion.main>
      </div>
    </div>
  );
}
