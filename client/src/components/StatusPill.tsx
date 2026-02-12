import { cn } from "@/lib/utils";

export function StatusPill({
  status,
  className,
}: {
  status: string;
  className?: string;
}) {
  const s = status.toLowerCase();
  const style =
    s === "delivered"
      ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-700"
      : s === "shipped"
        ? "border-sky-500/20 bg-sky-500/10 text-sky-700"
        : s === "confirmed"
          ? "border-amber-500/20 bg-amber-500/10 text-amber-800"
          : s === "cancelled"
            ? "border-red-500/20 bg-red-500/10 text-red-700"
            : "border-border bg-background/60 text-muted-foreground";

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold tracking-wide",
        style,
        className
      )}
      data-testid={`status-${s}`}
    >
      {status}
    </span>
  );
}
