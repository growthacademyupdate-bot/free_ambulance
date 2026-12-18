import { cn } from "@/lib/utils";

export function Logo({ className, light = false }: { className?: string; light?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <svg viewBox="0 0 64 64" className="size-8 shrink-0" aria-hidden="true">
        <rect width="64" height="64" rx="16" className="fill-primary" />
        <path d="M26 14h12v12h12v12H38v12H26V38H14V26h12z" className="fill-primary-foreground" />
        <path
          d="M14 32h9l4-7 6 14 4-7h13"
          fill="none"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="stroke-teal"
        />
      </svg>
      <span
        className={cn(
          "font-display text-lg font-extrabold tracking-tight",
          light ? "text-sidebar-foreground" : "text-foreground",
        )}
      >
        Medi<span className={light ? "text-sidebar-primary" : "text-teal"}>Connect</span>
      </span>
    </span>
  );
}
