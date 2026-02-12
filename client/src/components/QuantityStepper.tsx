import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

export function QuantityStepper({
  value,
  onChange,
  min = 1,
  max = 20,
  disabled,
  testId,
}: {
  value: number;
  onChange: (next: number) => void;
  min?: number;
  max?: number;
  disabled?: boolean;
  testId: string;
}) {
  return (
    <div className={cn("inline-flex items-center gap-2", disabled && "opacity-60")}>
      <button
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={disabled || value <= min}
        className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-border bg-card/70 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 aurelle-focus"
        data-testid={`${testId}-decrement`}
      >
        <Minus className="h-4 w-4" />
      </button>
      <div
        className="min-w-[44px] text-center text-sm font-semibold tabular-nums"
        data-testid={`${testId}-value`}
      >
        {value}
      </div>
      <button
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={disabled || value >= max}
        className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-border bg-card/70 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 aurelle-focus"
        data-testid={`${testId}-increment`}
      >
        <Plus className="h-4 w-4" />
      </button>
    </div>
  );
}
