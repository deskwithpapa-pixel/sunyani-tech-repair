import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  PRINT_FIELDS,
  PRINT_PRESETS,
  printOrderSlip,
  type PrintOptions,
  type PrintableOrder,
} from "@/lib/printOrder";

const STORAGE_KEY = "iaura-print-options";
const DEFAULT_OPTIONS = PRINT_PRESETS[0]!.options;

function loadSaved(): PrintOptions {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) return { ...DEFAULT_OPTIONS, ...(JSON.parse(raw) as Partial<PrintOptions>) };
  } catch {
    /* storage can be unavailable; fall back to the default */
  }
  return DEFAULT_OPTIONS;
}

export function PrintOrderDialog({
  order,
  onClose,
}: {
  order: PrintableOrder | null;
  onClose: () => void;
}) {
  const [opt, setOpt] = useState<PrintOptions>(DEFAULT_OPTIONS);
  useEffect(() => {
    if (order) setOpt(loadSaved());
  }, [order]);

  const print = () => {
    if (!order) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(opt));
    } catch {
      /* not critical */
    }
    if (!printOrderSlip(order, opt)) {
      toast.error(
        "Your browser blocked the print window. Allow pop-ups for this site and try again.",
      );
      return;
    }
    onClose();
  };

  return (
    <Dialog open={order !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Print order {order?.order_number}</DialogTitle>
          <DialogDescription>
            Pick a ready-made paper, or tick exactly what you want printed.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-2 sm:grid-cols-3">
          {PRINT_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setOpt(p.options)}
              className="rounded-xl border p-3 text-left text-sm hover:border-primary hover:bg-muted"
            >
              <span className="block font-semibold">{p.label}</span>
              <span className="mt-1 block text-xs text-muted-foreground">{p.help}</span>
            </button>
          ))}
        </div>

        <div className="space-y-2 rounded-xl border p-3">
          {PRINT_FIELDS.map((f) => (
            <label key={f.key} className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                className="mt-0.5 size-4"
                checked={opt[f.key]}
                onChange={(e) => setOpt({ ...opt, [f.key]: e.target.checked })}
              />
              <span>
                {f.label}
                {f.hint && <span className="block text-xs text-muted-foreground">{f.hint}</span>}
              </span>
            </label>
          ))}
        </div>

        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" onClick={print}>
            Print
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
