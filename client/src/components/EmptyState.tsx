import { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function EmptyState({
  icon,
  title,
  description,
  action,
  "data-testid": testId,
}: {
  icon: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  "data-testid"?: string;
}) {
  return (
    <div
      className="rounded-3xl border border-border bg-card/60 p-8 shadow-sm md:p-10"
      data-testid={testId}
    >
      <div className="mx-auto flex max-w-xl flex-col items-center text-center">
        <div className={cn("rounded-3xl border border-border bg-background/60 p-4 shadow-sm")}>
          {icon}
        </div>
        <h2 className="mt-5 text-2xl font-semibold tracking-tight">{title}</h2>
        {description && (
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>
        )}
        {action && <div className="mt-6">{action}</div>}
      </div>
    </div>
  );
}
