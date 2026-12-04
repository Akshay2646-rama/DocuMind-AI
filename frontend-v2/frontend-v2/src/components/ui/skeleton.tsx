import { cn } from "@/lib/utils";

/** Grey pulsing block shown while data loads, so the layout doesn't jump. */
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-md bg-surface-2", className)} />;
}
