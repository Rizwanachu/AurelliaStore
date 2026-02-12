import { cn } from "@/lib/utils";

export function LoadingBlock({
  lines = 3,
  className,
  "data-testid": testId,
}: {
  lines?: number;
  className?: string;
  "data-testid"?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-3xl border border-border bg-card/60 p-6 shadow-sm",
        className
      )}
      data-testid={testId}
    >
      <div className="flex items-center justify-between gap-4">
        <div className="h-3 w-32 rounded-full bg-muted shimmer" />
        <div className="h-8 w-24 rounded-2xl bg-muted shimmer" />
      </div>
      <div className="mt-6 space-y-3">
        {Array.from({ length: lines }).map((_, i) => (
          <div
            key={i}
            className={cn(
              "h-3 rounded-full bg-muted shimmer",
              i === 0 ? "w-10/12" : i === 1 ? "w-9/12" : "w-7/12"
            )}
          />
        ))}
      </div>
    </div>
  );
}
