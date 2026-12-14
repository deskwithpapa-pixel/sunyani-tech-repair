import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";

import { Container } from "@/components/site/Section";
import { supabase } from "@/integrations/supabase/client";
import { recordRegistrationPolicyAcceptance } from "@/lib/policyAcceptance";

export const Route = createFileRoute("/auth/callback")({
  head: () => ({
    meta: [
      { title: "Confirming Your Account — iAURA" },
      {
        name: "description",
        content: "Confirming your iAURA account so you can sign in and place orders.",
      },
    ],
  }),
  component: AuthCallbackPage,
});

type ViewState =
  | { status: "checking" }
  | { status: "success" }
  | { status: "confirmed" }
  | { status: "error"; message: string };

// Supabase has already confirmed the email by the time the browser lands here.
// When the link is opened in a different browser or app than the one used to sign
// up, the browser cannot finish signing in (no PKCE verifier), but the account is
// confirmed and the person only needs to sign in.
function isMissingVerifier(message: string | undefined | null): boolean {
  const text = (message ?? "").toLowerCase();
  return text.includes("code verifier") || text.includes("pkce");
}

function getUrlError(): string | null {
  if (typeof window === "undefined") return null;

  const hash = window.location.hash.startsWith("#")
    ? window.location.hash.slice(1)
    : window.location.hash;
  const params = new URLSearchParams(hash || window.location.search);
  const errorCode = params.get("error_code") || params.get("error");
  const description = params.get("error_description");

  if (!errorCode && !description) return null;
  if (errorCode === "otp_expired" || description?.toLowerCase().includes("expired")) {
    return "This confirmation link has expired or was already used. Request a new link by signing up again, or sign in if your email is already confirmed.";
  }
  return description
    ? decodeURIComponent(description.replace(/\+/g, " "))
    : "We couldn't confirm your account. The link may be invalid or expired.";
}

function AuthCallbackPage() {
  const navigate = useNavigate();
  const [state, setState] = useState<ViewState>({ status: "checking" });
  const completedRef = useRef(false);

  useEffect(() => {
    const urlError = getUrlError();
    if (urlError) {
      setState({ status: "error", message: urlError });
      return;
    }

    let active = true;
    let redirectId: number | undefined;

    const finish = () => {
      if (!active || completedRef.current) return;
      completedRef.current = true;
      void recordRegistrationPolicyAcceptance();
      setState({ status: "success" });
      if (typeof window !== "undefined") {
        window.history.replaceState({}, "", window.location.pathname);
      }
      redirectId = window.setTimeout(() => {
        if (active) navigate({ to: "/", replace: true });
      }, 800);
    };

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) finish();
    });

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          setState(
            isMissingVerifier(error.message)
              ? { status: "confirmed" }
              : { status: "error", message: error.message },
          );
          return;
        }
        if (data.session) {
          finish();
          return;
        }

        const params = new URLSearchParams(window.location.search);
        const code = params.get("code");
        if (code) {
          supabase.auth
            .exchangeCodeForSession(code)
            .then(({ data: exchanged, error: exchangeError }) => {
              if (!active) return;
              if (exchanged.session) {
                finish();
              } else if (isMissingVerifier(exchangeError?.message)) {
                setState({ status: "confirmed" });
              } else {
                setState({
                  status: "error",
                  message:
                    exchangeError?.message ??
                    "We couldn't create your session. The link may have expired or been opened in a different browser.",
                });
              }
            });
        }
      })
      .catch(() => {
        if (active) {
          setState({
            status: "error",
            message: "We couldn't verify your account. Please try signing in.",
          });
        }
      });

    const timeoutId = window.setTimeout(() => {
      if (!active || completedRef.current) return;
      setState((current) =>
        current.status === "checking"
          ? {
              status: "error",
              message:
                "We couldn't confirm your session. The link may have expired, or it was opened in a different browser. Please sign in or request a new confirmation email.",
            }
          : current,
      );
    }, 8000);

    return () => {
      active = false;
      window.clearTimeout(timeoutId);
      if (redirectId) window.clearTimeout(redirectId);
      subscription.subscription.unsubscribe();
    };
  }, [navigate]);

  return (
    <div className="py-16 sm:py-24">
      <Container>
        <div className="mx-auto max-w-md rounded-2xl border border-border bg-card p-6 text-center shadow-[var(--shadow-card)] sm:p-8">
          {state.status === "checking" && (
            <>
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
                <Loader2 className="h-7 w-7 animate-spin text-primary" />
              </div>
              <h1 className="mt-5 font-display text-2xl font-extrabold">Confirming your email</h1>
              <p className="mt-2 text-sm text-muted-foreground">
                This only takes a moment. Please don’t close this page.
              </p>
            </>
          )}

          {state.status === "success" && (
            <>
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
                <CheckCircle2 className="h-7 w-7 text-primary" />
              </div>
              <h1 className="mt-5 font-display text-2xl font-extrabold">Email confirmed</h1>
              <p className="mt-2 text-sm text-muted-foreground">
                Your account is ready. Taking you to the home page…
              </p>
            </>
          )}

          {state.status === "confirmed" && (
            <>
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
                <CheckCircle2 className="h-7 w-7 text-primary" />
              </div>
              <h1 className="mt-5 font-display text-2xl font-extrabold">Email confirmed</h1>
              <p className="mt-2 text-sm text-muted-foreground">
                Your account is ready. Sign in with your email and password to continue.
              </p>
              <div className="mt-6 grid gap-2">
                <Link
                  to="/login"
                  className="inline-flex h-11 items-center justify-center rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
                >
                  Sign in
                </Link>
              </div>
            </>
          )}

          {state.status === "error" && (
            <>
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-destructive/10">
                <AlertCircle className="h-7 w-7 text-destructive" />
              </div>
              <h1 className="mt-5 font-display text-2xl font-extrabold">
                Couldn’t confirm your email
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{state.message}</p>
              <div className="mt-6 grid gap-2">
                <Link
                  to="/login"
                  className="inline-flex h-11 items-center justify-center rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
                >
                  Go to sign in
                </Link>
                <Link
                  to="/register"
                  className="inline-flex h-11 items-center justify-center rounded-xl border border-border px-5 text-sm font-medium transition-colors hover:bg-surface"
                >
                  Request a new link
                </Link>
              </div>
            </>
          )}
        </div>
      </Container>
    </div>
  );
}
