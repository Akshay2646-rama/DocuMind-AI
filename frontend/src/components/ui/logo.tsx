import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 font-semibold tracking-tight", className)}>
      <svg viewBox="0 0 32 32" className="size-7" aria-hidden>
        <rect width="32" height="32" rx="8" className="fill-accent" />
        <path d="M10 8h7a7 7 0 0 1 0 14h-3v2h-4V8zm4 4v6h3a3 3 0 0 0 0-6h-3z" fill="#fff" />
      </svg>
      <span>
        DocuMind <span className="text-accent">AI</span>
      </span>
    </span>
  );
}
