import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Logo } from "@/components/ui/logo";
import { ThemeToggle } from "@/components/layout/ThemeToggle";

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}

/** Shared frame for Login and Register: centered card with a soft glow. */
export function AuthLayout({ title, subtitle, children, footer }: AuthLayoutProps) {
  return (
    <div className="relative flex min-h-screen flex-col bg-hero-glow">
      <div className="pointer-events-none absolute inset-0 bg-grid" aria-hidden />
      <header className="relative flex items-center justify-between px-6 py-5">
        <Link to="/" aria-label="DocuMind AI home">
          <Logo />
        </Link>
        <ThemeToggle />
      </header>

      <main className="relative flex flex-1 items-center justify-center px-4 pb-16">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
          className="w-full max-w-[400px]"
        >
          <div className="mb-8 text-center">
            <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
            <p className="mt-2 text-muted">{subtitle}</p>
          </div>
          <div className="rounded-xl border border-border bg-surface/80 p-6 shadow-2xl shadow-black/20 backdrop-blur">
            {children}
          </div>
          <p className="mt-6 text-center text-muted">{footer}</p>
        </motion.div>
      </main>
    </div>
  );
}
