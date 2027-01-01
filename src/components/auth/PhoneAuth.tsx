import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { normalizeGhPhone, prettyPhone } from "@/lib/phone";
import { recordRegistrationPolicyAcceptance } from "@/lib/policyAcceptance";
import { PolicyAcceptance } from "@/components/site/PolicyAcceptance";

const field =
  "h-12 w-full rounded-xl border border-input bg-background px-4 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";

type Props = {
  /** Called once the customer is signed in. */
  onDone: () => void;
  /** Ask for a name (used on the "Create account" page). */
  askName?: boolean;
  idPrefix?: string;
};

/** Phone number + 6-digit SMS code. The same flow signs in existing customers and creates new accounts. */
export function PhoneAuth({ onDone, askName = false, idPrefix = "ph" }: Props) {
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [name, setName] = useState("");
  const [phoneInput, setPhoneInput] = useState("");
  const [phone, setPhone] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  async function send() {
    const p = normalizeGhPhone(phoneInput);
    if (!p) {
      setError("Enter a valid Ghana number, like 024 123 4567.");
      return;
    }
    if (askName && !name.trim()) {
      setError("Please enter your name.");
      return;
    }
    if (!accepted) {
      setError("Please accept the Terms and Privacy Policy to continue.");
      return;
    }
    setError(null);
    setBusy(true);
    const { error: err } = await supabase.auth.signInWithOtp({
      phone: p,
      options: {
        data: {
          ...(name.trim() ? { full_name: name.trim() } : {}),
          phone: p,
          policy_acceptance: true,
        },
      },
    });
    setBusy(false);
    if (err) {
      setError(
        /rate|seconds|too many/i.test(err.message)
          ? "Please wait a minute before asking for another code."
          : "We couldn't send the code. Check the number and try again.",
      );
      return;
    }
    setPhone(p);
    setStep("code");
    setWait(60);
    setCode("");
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    if (!phone) return;
    if (!/^\d{6}$/.test(code)) {
      setError("Enter the 6-digit code from the SMS.");
      return;
    }
    setError(null);
    setBusy(true);
    const { error: err } = await supabase.auth.verifyOtp({ phone, token: code, type: "sms" });
    if (err) {
      setBusy(false);
      setError("That code is wrong or has expired. Try again or get a new code.");
      return;
    }
    if (name.trim()) {
      await supabase.auth.updateUser({ data: { full_name: name.trim() } });
    }
    void recordRegistrationPolicyAcceptance();
    setBusy(false);
    toast.success("You're signed in");
    onDone();
  }

  if (step === "code" && phone) {
    return (
      <form onSubmit={verify} className="space-y-4">
        <p className="text-sm text-muted-foreground">
          We sent a 6-digit code to <span className="font-semibold text-foreground">{prettyPhone(phone)}</span>.
        </p>
        <div>
          <label htmlFor={`${idPrefix}-code`} className="mb-1.5 block text-sm font-medium">
            SMS code
          </label>
          <input
            id={`${idPrefix}-code`}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            autoFocus
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            className={`${field} text-center text-xl tracking-[0.5em]`}
            placeholder="••••••"
          />
        </div>
        {error && <p className="text-sm text-destructive">{error}</p>}
        <button
          type="submit"
          disabled={busy}
          className="h-12 w-full rounded-xl bg-primary text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
        >
          {busy ? "Checking…" : "Verify and continue"}
        </button>
        <div className="flex items-center justify-between text-sm">
          <button type="button" onClick={() => { setStep("phone"); setError(null); }} className="text-primary hover:underline">
            Change number
          </button>
          <button
            type="button"
            disabled={wait > 0 || busy}
            onClick={send}
            className="font-semibold text-primary hover:underline disabled:opacity-50 disabled:no-underline"
          >
            {wait > 0 ? `Send again in ${wait}s` : "Send a new code"}
          </button>
        </div>
      </form>
    );
  }

  return (
    <form onSubmit={(e) => { e.preventDefault(); void send(); }} className="space-y-4">
      {askName && (
        <div>
          <label htmlFor={`${idPrefix}-name`} className="mb-1.5 block text-sm font-medium">Your name</label>
          <input id={`${idPrefix}-name`} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={field} />
        </div>
      )}
      <div>
        <label htmlFor={`${idPrefix}-phone`} className="mb-1.5 block text-sm font-medium">Phone number</label>
        <input
          id={`${idPrefix}-phone`}
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="024 123 4567"
          value={phoneInput}
          onChange={(e) => setPhoneInput(e.target.value)}
          className={field}
        />
        <p className="mt-1.5 text-xs text-muted-foreground">We'll text you a 6-digit code. No password needed.</p>
      </div>
      <PolicyAcceptance id={`${idPrefix}-policy`} checked={accepted} onChange={setAccepted} />
      {error && <p className="text-sm text-destructive">{error}</p>}
      <button
        type="submit"
        disabled={busy}
        className="h-12 w-full rounded-xl bg-primary text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
      >
        {busy ? "Sending code…" : "Send me a code"}
      </button>
    </form>
  );
}

export function AuthMethodTabs({ value, onChange }: { value: "phone" | "email"; onChange: (v: "phone" | "email") => void }) {
  const base = "flex-1 rounded-lg py-2 text-sm font-semibold transition-colors";
  return (
    <div role="tablist" className="mt-5 flex gap-1 rounded-xl bg-surface p-1">
      <button role="tab" aria-selected={value === "phone"} type="button" onClick={() => onChange("phone")} className={`${base} ${value === "phone" ? "bg-background shadow-sm" : "text-muted-foreground"}`}>
        Phone number
      </button>
      <button role="tab" aria-selected={value === "email"} type="button" onClick={() => onChange("email")} className={`${base} ${value === "email" ? "bg-background shadow-sm" : "text-muted-foreground"}`}>
        Email
      </button>
    </div>
  );
}
