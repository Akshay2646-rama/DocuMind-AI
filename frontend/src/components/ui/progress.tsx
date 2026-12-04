import { cn } from "@/lib/utils";

export function Progress({ value, className, indeterminate }: { value: number; className?: string; indeterminate?: boolean }) {
  return (
    <div
      className={cn("h-1.5 w-full overflow-hidden rounded-full bg-surface-2", className)}
      role="progressbar"
      aria-valuenow={indeterminate ? undefined : value}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={cn("h-full rounded-full bg-accent transition-all duration-300", indeterminate && "animate-pulse")}
        style={{ width: `${indeterminate ? 100 : value}%` }}
      />
    </div>
  );
}
