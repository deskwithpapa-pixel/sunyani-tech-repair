import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { CheckCircle2, Loader2, MessageCircle } from "lucide-react";
import { toast } from "sonner";

import { submitPreOrderRequest } from "@/lib/requests";
import { useAuth } from "@/lib/auth";
import { whatsappLink } from "@/lib/site";

type Errors = Partial<Record<"item" | "name" | "phone" | "quantity", string>>;

const fieldClass =
  "h-12 w-full rounded-xl border border-input bg-background px-4 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring aria-[invalid=true]:border-destructive";

export function PreOrderRequestForm({
  initialItem,
  productId,
}: {
  initialItem?: string | undefined;
  productId?: string | undefined;
}) {
  const { user } = useAuth();
  const [errors, setErrors] = useState<Errors>({});
  const [code, setCode] = useState<string | null>(null);

  const submit = useMutation({
    mutationFn: submitPreOrderRequest,
    onSuccess: (trackingCode) => {
      setCode(trackingCode);
      toast.success("Request received", { description: `Your reference is ${trackingCode}.` });
    },
    onError: (error: Error) =>
      toast.error(
        error.message.includes("Too many requests")
          ? "Too many requests from this number. Please try again later."
          : "Could not send your request. Please try again.",
      ),
  });

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submit.isPending) return;
    const form = new FormData(e.currentTarget);
    const get = (key: string) => String(form.get(key) ?? "").trim();
    const next: Errors = {};

    const item = get("item");
    if (!item) next.item = "Tell us which item you want.";
    const name = get("name");
    if (!name) next.name = "Enter your name.";
    const phone = get("phone");
    if (!phone) next.phone = "Enter a phone number we can reach you on.";
    else if (phone.replace(/\D/g, "").length < 9) next.phone = "Enter a valid phone number.";
    const quantity = Number(get("quantity") || "1");
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99)
      next.quantity = "Enter a quantity from 1 to 99.";

    setErrors(next);
    if (Object.keys(next).length > 0) return;

    submit.mutate({
      name,
      phone,
      email: get("email") || undefined,
      item,
      details: get("details") || undefined,
      quantity,
      productId: productId ?? null,
    });
  }

  if (code) {
    return (
      <div className="rounded-2xl border border-border bg-card p-6 text-center shadow-[var(--shadow-card)] sm:p-8">
        <CheckCircle2 className="mx-auto size-10 text-brand-green" aria-hidden="true" />
        <h2 className="mt-3 text-lg font-bold">Request received</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Your reference is <span className="font-mono font-bold text-foreground">{code}</span>. We
          will get back to you with availability, price and delivery time.
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <a
            href={whatsappLink(`Hello iAURA, I just sent a pre-order request ${code}.`)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-brand-green px-5 py-2.5 text-sm font-bold text-brand-green-foreground hover:opacity-90"
          >
            <MessageCircle className="size-4" aria-hidden="true" />
            Message us about it
          </a>
          <button
            type="button"
            onClick={() => setCode(null)}
            className="rounded-full border border-border px-5 py-2.5 text-sm font-semibold hover:bg-surface"
          >
            Send another request
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-card)] sm:p-8"
    >
      <h2 className="text-lg font-bold">Request an item</h2>
      <p className="mt-1 text-sm text-muted-foreground">Fields marked with * are required.</p>

      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="item" className="mb-1.5 block text-sm font-medium">
            What do you want? *
          </label>
          <input
            id="item"
            name="item"
            defaultValue={initialItem ?? ""}
            maxLength={200}
            placeholder="e.g. Samsung Galaxy S24, black, 256GB"
            className={fieldClass}
            aria-invalid={!!errors.item}
          />
          {errors.item && <p className="mt-1.5 text-xs text-destructive">{errors.item}</p>}
        </div>

        <div>
          <label htmlFor="quantity" className="mb-1.5 block text-sm font-medium">
            Quantity
          </label>
          <input
            id="quantity"
            name="quantity"
            type="number"
            min={1}
            max={99}
            defaultValue={1}
            inputMode="numeric"
            className={fieldClass}
            aria-invalid={!!errors.quantity}
          />
          {errors.quantity && <p className="mt-1.5 text-xs text-destructive">{errors.quantity}</p>}
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="details" className="mb-1.5 block text-sm font-medium">
            Details (colour, size, model, link)
          </label>
          <textarea
            id="details"
            name="details"
            rows={3}
            maxLength={1000}
            className="w-full rounded-xl border border-input bg-background px-4 py-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>

        <div>
          <label htmlFor="name" className="mb-1.5 block text-sm font-medium">
            Your name *
          </label>
          <input
            id="name"
            name="name"
            maxLength={100}
            autoComplete="name"
            className={fieldClass}
            aria-invalid={!!errors.name}
          />
          {errors.name && <p className="mt-1.5 text-xs text-destructive">{errors.name}</p>}
        </div>

        <div>
          <label htmlFor="phone" className="mb-1.5 block text-sm font-medium">
            Phone / WhatsApp *
          </label>
          <input
            id="phone"
            name="phone"
            type="tel"
            maxLength={20}
            autoComplete="tel"
            className={fieldClass}
            aria-invalid={!!errors.phone}
          />
          {errors.phone && <p className="mt-1.5 text-xs text-destructive">{errors.phone}</p>}
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="email" className="mb-1.5 block text-sm font-medium">
            Email (optional)
          </label>
          <input
            id="email"
            name="email"
            type="email"
            maxLength={255}
            autoComplete="email"
            defaultValue={user?.email ?? ""}
            className={fieldClass}
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={submit.isPending}
        className="mt-6 inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-primary px-8 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
      >
        {submit.isPending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
        Send request
      </button>
    </form>
  );
}
