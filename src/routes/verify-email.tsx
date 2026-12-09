import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { Container } from "@/components/site/Section";
import { supabase } from "@/integrations/supabase/client";
import { recordRegistrationPolicyAcceptance } from "@/lib/policyAcceptance";

const verifyEmailSearchSchema = z.object({ email: z.string().email().optional() });

export const Route = createFileRoute("/verify-email")({
  validateSearch: verifyEmailSearchSchema,
  head: () => ({
    meta: [
      { title: "Verify Your Email - iAURA Mobile" },
      {
        name: "description",
        content: "Enter the verification code sent to your iAURA Mobile email address.",
      },
    ],
  }),
  component: VerifyEmailPage,
});

function VerifyEmailPage() {
  const navigate = useNavigate();
  const { email: initialEmail } = Route.useSearch();
  const [email, setEmail] = useState(initialEmail ?? "");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [resendBusy, setResendBusy] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const target = email.trim();
    const token = code.replace(/\D/g, "");
    if (token.length !== 6) {
      toast.error("Enter the 6-digit verification code from your email.");
      return;
    }

    setBusy(true);
    const { error } = await supabase.auth.verifyOtp({ email: target, token, type: "signup" });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }

    await recordRegistrationPolicyAcceptance();
    toast.success("Email verified");
    navigate({ to: "/dashboard" });
  }

  async function onResend() {
    const target = email.trim();
    if (!target) {
      toast.error("Enter your email address first.");
      return;
    }

    setResendBusy(true);
    const { error } = await supabase.auth.resend({ type: "signup", email: target });
    setResendBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }

    setCode("");
    toast.success("A new verification code is on its way.");
  }

  return (
    <div className="py-12 sm:py-16">
      <Container>
        <div className="mx-auto max-w-md rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-card)] sm:p-8">
          <h1 className="font-display text-2xl font-extrabold">Verify your email</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            We sent a 6-digit verification code to your email address. Enter it below to finish
            creating your account.
          </p>
          <form onSubmit={onSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm font-medium">
                Email
              </label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="h-12 w-full rounded-xl border border-input bg-background px-4 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
            <div>
              <label htmlFor="verification-code" className="mb-1.5 block text-sm font-medium">
                Verification code
              </label>
              <input
                id="verification-code"
                type="text"
                required
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                value={code}
                onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="123456"
                className="h-12 w-full rounded-xl border border-input bg-background px-4 text-center font-mono text-lg tracking-[0.35em] outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="h-12 w-full rounded-xl bg-primary text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {busy ? "Verifying..." : "Verify email"}
            </button>
          </form>
          <button
            type="button"
            onClick={onResend}
            disabled={resendBusy}
            className="mt-4 text-sm font-semibold text-primary underline-offset-4 hover:underline disabled:opacity-50"
          >
            {resendBusy ? "Sending a new code..." : "Didn't get a code? Resend"}
          </button>
          <p className="mt-5 text-sm text-muted-foreground">
            Already confirmed?{" "}
            <Link to="/login" className="font-semibold text-primary hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </Container>
    </div>
  );
}
