import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

export function Stars({
  rating,
  className,
  size = "sm",
}: {
  rating: number;
  className?: string;
  size?: "sm" | "md";
}) {
  const s = size === "md" ? "h-4 w-4" : "h-3.5 w-3.5";
  const r = Math.max(0, Math.min(5, rating));
  return (
    <div className={cn("flex items-center gap-1", className)} aria-label={`Rating ${r} out of 5`}>
      {Array.from({ length: 5 }).map((_, i) => {
        const filled = i + 1 <= r;
        return (
          <Star
            key={i}
            className={cn(
              s,
              "transition-colors",
              filled ? "fill-primary text-primary" : "text-border"
            )}
          />
        );
      })}
    </div>
  );
}
