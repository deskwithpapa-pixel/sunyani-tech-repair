import { Minus, Plus } from "lucide-react";

import { cn } from "@/lib/utils";

export function QuantityStepper({
  value,
  max,
  onChange,
  label,
  size = "default",
  className,
}: {
  value: number;
  max: number;
  onChange: (quantity: number) => void;
  label: string;
  size?: "default" | "sm";
  className?: string;
}) {
  const compact = size === "sm";
  const upperLimit = Math.max(0, Math.floor(max));
  const canIncrease = value < upperLimit;

  return (
    <div
      role="group"
      aria-label={`Quantity for ${label}`}
      className={cn(
        "inline-flex items-center justify-between overflow-hidden rounded-lg border border-border bg-background",
        compact ? "h-8" : "h-11 rounded-xl",
        className,
      )}
    >
      <button
        type="button"
        onClick={() => onChange(Math.max(0, value - 1))}
        disabled={value <= 0}
        aria-label={value === 1 ? `Remove ${label} from basket` : `Decrease quantity for ${label}`}
        className={cn(
          "grid h-full shrink-0 place-items-center text-muted-foreground transition-colors hover:bg-surface hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40",
          compact ? "w-7" : "w-10",
        )}
      >
        <Minus className={compact ? "size-3.5" : "size-4"} />
      </button>
      <span
        aria-live="polite"
        className={cn(
          "flex-1 text-center font-semibold tabular-nums",
          compact ? "min-w-6 text-xs" : "min-w-8 text-sm",
        )}
      >
        {value}
      </span>
      <button
        type="button"
        onClick={() => onChange(Math.min(upperLimit, value + 1))}
        disabled={!canIncrease}
        aria-label={`Increase quantity for ${label}`}
        className={cn(
          "grid h-full shrink-0 place-items-center text-muted-foreground transition-colors hover:bg-surface hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40",
          compact ? "w-7" : "w-10",
        )}
      >
        <Plus className={compact ? "size-3.5" : "size-4"} />
      </button>
    </div>
  );
}
