import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { PolicyAcceptance } from "@/components/site/PolicyAcceptance";
import { Container } from "@/components/site/Section";
import { supabase } from "@/integrations/supabase/client";
import { recordRegistrationPolicyAcceptance } from "@/lib/policyAcceptance";

export const Route = createFileRoute("/register")({
  head: () => ({
    meta: [
      { title: "Create an Account - iAURA Mobile" },
      {
        name: "description",
        content:
          "Create an iAURA Mobile account to place orders, track repairs and save your wishlist in Sunyani, Ghana.",
      },
      { property: "og:title", content: "Create an Account - iAURA Mobile" },
      { property: "og:description", content: "Register for an iAURA Mobile customer account." },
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

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!acceptedPolicies) {
      setPolicyError("Please accept the Terms and Privacy Policy to create an account.");
      return;
    }

    setPolicyError(null);
    setBusy(true);
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName, phone, policy_acceptance: true } },
    });
    setBusy(false);

    if (error) {
      toast.error(error.message);
      return;
    }

    if (data.session) {
      await recordRegistrationPolicyAcceptance();
      toast.success("Account created");
      navigate({ to: "/dashboard" });
      return;
    }

    navigate({ to: "/verify-email", search: { email: email.trim() } });
  }

  return (
    <div className="py-12 sm:py-16">
      <Container>
        <div className="mx-auto max-w-md rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-card)] sm:p-8">
          <h1 className="font-display text-2xl font-extrabold">Create your account</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Track your repairs and orders in one place.
          </p>
          <form onSubmit={onSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="fullName" className="mb-1.5 block text-sm font-medium">
                Full name
              </label>
              <input
                id="fullName"
                required
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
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
                onChange={(event) => setPhone(event.target.value)}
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
                onChange={(event) => setEmail(event.target.value)}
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
                onChange={(event) => setPassword(event.target.value)}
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
              {busy ? "Creating account..." : "Create account"}
            </button>
          </form>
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
