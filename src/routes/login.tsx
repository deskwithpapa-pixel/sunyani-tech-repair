import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { Container } from "@/components/site/Section";
import { recordRegistrationPolicyAcceptance } from "@/lib/policyAcceptance";
import { supabase } from "@/integrations/supabase/client";
import { AuthMethodTabs, PhoneAuth } from "@/components/auth/PhoneAuth";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Sign In — iAura" },
      {
        name: "description",
        content:
          "Sign in to your iAura account to follow your orders, repairs and wishlist.",
      },
      { property: "og:title", content: "Sign In — iAura" },
      { property: "og:description", content: "Access your iAura customer account." },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [resendBusy, setResendBusy] = useState(false);
  const [resent, setResent] = useState(false);
  const [method, setMethod] = useState<"phone" | "email">("phone");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setLoginError(null);
    setResent(false);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) {
      setLoginError(
        error.message === "Invalid login credentials"
          ? "Email or password is incorrect, or your email hasn’t been confirmed yet."
          : error.message,
      );
      toast.error(error.message);
      return;
    }
    toast.success("Welcome back");
    void recordRegistrationPolicyAcceptance();
    navigate({ to: "/" });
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
    toast.success("If that account still needs confirmation, a new link is on its way.");
  }

  return (
    <div className="py-12 sm:py-16">
      <Container>
        <div className="mx-auto max-w-md rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-card)] sm:p-8">
          <h1 className="font-display text-2xl font-extrabold">Sign in</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Use your phone number or your email.
          </p>
          <AuthMethodTabs value={method} onChange={setMethod} />
          {method === "phone" && (
            <div className="mt-6">
              <PhoneAuth idPrefix="login" onDone={() => navigate({ to: "/" })} />
            </div>
          )}
          {method === "email" && loginError && (
            <div className="mt-4 rounded-xl border border-destructive/20 bg-destructive/10 p-4 text-sm">
              <p className="text-destructive">{loginError}</p>
              <button
                type="button"
                onClick={onResend}
                disabled={resendBusy}
                className="mt-2 font-semibold text-primary underline-offset-4 hover:underline disabled:opacity-50"
              >
                {resendBusy
                  ? "Sending confirmation…"
                  : resent
                    ? "Send another confirmation email"
                    : "Resend confirmation email"}
              </button>
              {resent && (
                <p className="mt-2 text-xs text-muted-foreground">
                  Check your inbox and spam folder. The link opens a secure confirmation page.
                </p>
              )}
            </div>
          )}
          {method === "email" && <form onSubmit={onSubmit} className="mt-6 space-y-4">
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
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-12 w-full rounded-xl border border-input bg-background px-4 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="h-12 w-full rounded-xl bg-primary text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {busy ? "Signing in…" : "Sign in"}
            </button>
          </form>}
          <div className="mt-5 flex items-center justify-between text-sm">
            <Link to="/forgot-password" className="text-primary hover:underline">
              Forgot password?
            </Link>
            <Link to="/register" className="font-semibold text-primary hover:underline">
              Create an account
            </Link>
          </div>
        </div>
      </Container>
    </div>
  );
}
