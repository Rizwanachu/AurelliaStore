import { cn } from "@/lib/utils";

function toMoney(v: string | number | null | undefined) {
  if (v === null || v === undefined) return "—";
  const n = typeof v === "number" ? v : Number(v);
  if (Number.isNaN(n)) return String(v);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);
}

export function Price({
  value,
  compareAt,
  className,
  size = "md",
}: {
  value: string | number;
  compareAt?: string | number | null;
  className?: string;
  size?: "sm" | "md" | "lg";
}) {
  const hasCompare =
    compareAt !== null &&
    compareAt !== undefined &&
    Number(compareAt) > Number(value);

  const sizeClass =
    size === "sm"
      ? "text-sm"
      : size === "lg"
        ? "text-2xl"
        : "text-lg";

  return (
    <div className={cn("flex items-baseline gap-2", className)}>
      <div className={cn("font-semibold tracking-tight", sizeClass)}>
        {toMoney(value)}
      </div>
      {hasCompare && (
        <div className="text-sm text-muted-foreground line-through">
          {toMoney(compareAt as any)}
        </div>
      )}
    </div>
  );
}

export function formatMoneyINR(v: string | number) {
  return toMoney(v);
}
