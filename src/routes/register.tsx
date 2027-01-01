import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { PolicyAcceptance } from "@/components/site/PolicyAcceptance";
import { Container } from "@/components/site/Section";
import { supabase } from "@/integrations/supabase/client";
import { AuthMethodTabs, PhoneAuth } from "@/components/auth/PhoneAuth";
import { recordRegistrationPolicyAcceptance } from "@/lib/policyAcceptance";

export const Route = createFileRoute("/register")({
  head: () => ({
    meta: [
      { title: "Create an Account — iAura" },
      {
        name: "description",
        content:
          "Create an iAura account to place orders, track repairs and save your wishlist.",
      },
      { property: "og:title", content: "Create an Account — iAura" },
      { property: "og:description", content: "Register for an iAura customer account." },
    ],
  }),
  component: RegisterPage,
});

function RegisterPage() {
  const navigate = useNavigate();
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [acceptedPolicies, setAcceptedPolicies] = useState(false);
  const [policyError, setPolicyError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [checkEmail, setCheckEmail] = useState(false);
  const [resendBusy, setResendBusy] = useState(false);
  const [resent, setResent] = useState(false);
  const [method, setMethod] = useState<"phone" | "email">("phone");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!acceptedPolicies) {
      setPolicyError("Please accept the Terms and Privacy Policy to create an account.");
      return;
    }
    setPolicyError(null);
    setBusy(true);
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
        data: { full_name: fullName, phone, policy_acceptance: true },
      },
    });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    if (data.session) {
      await recordRegistrationPolicyAcceptance();
      toast.success("Account created");
      navigate({ to: "/" });
    } else {
      setCheckEmail(true);
    }
  }

  async function onResend() {
    const target = email.trim();
    if (!target) {
      toast.error("Enter your email address first.");
      return;
    }
    setResendBusy(true);
    const { error } = await supabase.auth.resend({
      type: "signup",
      email: target,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    setResendBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setResent(true);
    toast.success("A new confirmation link is on its way.");
  }

  return (
    <div className="py-12 sm:py-16">
      <Container>
        <div className="mx-auto max-w-md rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-card)] sm:p-8">
          <h1 className="font-display text-2xl font-extrabold">Create your account</h1>
          {checkEmail ? (
            <>
              <p className="mt-4 rounded-xl bg-surface p-4 text-sm leading-relaxed">
                Almost done — check your email and click the confirmation link. Once confirmed you
                can sign in.
              </p>
              <button
                type="button"
                onClick={onResend}
                disabled={resendBusy}
                className="mt-3 text-sm font-semibold text-primary underline-offset-4 hover:underline disabled:opacity-50"
              >
                {resendBusy
                  ? "Sending a new link…"
                  : resent
                    ? "Send another confirmation email"
                    : "Didn’t get it? Resend confirmation email"}
              </button>
              {resent && (
                <p className="mt-2 text-xs text-muted-foreground">
                  Check your inbox and spam folder, and use the newest email.
                </p>
              )}
            </>
          ) : (
            <>
              <p className="mt-2 text-sm text-muted-foreground">
                Track your orders in one place.
              </p>
              <AuthMethodTabs value={method} onChange={setMethod} />
              {method === "phone" && (
                <div className="mt-6">
                  <PhoneAuth askName idPrefix="reg" onDone={() => navigate({ to: "/" })} />
                </div>
              )}
              {method === "email" && <form onSubmit={onSubmit} className="mt-6 space-y-4">
                <div>
                  <label htmlFor="fullName" className="mb-1.5 block text-sm font-medium">
                    Full name
                  </label>
                  <input
                    id="fullName"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="h-12 w-full rounded-xl border border-input bg-background px-4 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                </div>
                <div>
                  <label htmlFor="phone" className="mb-1.5 block text-sm font-medium">
                    Phone number
                  </label>
                  <input
                    id="phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="h-12 w-full rounded-xl border border-input bg-background px-4 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                </div>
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
                    onChange={(e) => setEmail(e.target.value)}
                    className="h-12 w-full rounded-xl border border-input bg-background px-4 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                </div>
                <div>
                  <label htmlFor="password" className="mb-1.5 block text-sm font-medium">
                    Password
                  </label>
                  <input
                    id="password"
                    type="password"
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-12 w-full rounded-xl border border-input bg-background px-4 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                </div>
                <PolicyAcceptance
                  id="registration-policies"
                  checked={acceptedPolicies}
                  onChange={(checked) => {
                    setAcceptedPolicies(checked);
                    if (checked) setPolicyError(null);
                  }}
                  error={policyError ?? undefined}
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="h-12 w-full rounded-xl bg-primary text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
                >
                  {busy ? "Creating account…" : "Create account"}
                </button>
              </form>}
            </>
          )}
          <p className="mt-5 text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link to="/login" className="font-semibold text-primary hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </Container>
    </div>
  );
}
