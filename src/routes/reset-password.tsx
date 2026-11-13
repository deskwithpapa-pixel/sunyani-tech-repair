import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";

import { Container } from "@/components/site/Section";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Choose a New Password — iAURA Mobile" },
      {
        name: "description",
        content: "Set a new password for your iAURA Mobile customer account.",
      },
      { property: "og:title", content: "Choose a New Password — iAURA Mobile" },
      { property: "og:description", content: "Set a new iAURA Mobile account password." },
    ],
  }),
  component: ResetPasswordPage,
});

type ViewState = "checking" | "ready" | "error" | "success";

function getUrlAuthError(): { code: string | null; description: string | null } | null {
  if (typeof window === "undefined") return null;

  try {
    const hash = window.location.hash.startsWith("#")
      ? window.location.hash.slice(1)
      : window.location.hash;
    const hashParams = new URLSearchParams(hash);
    const searchParams = new URLSearchParams(window.location.search);

    const errorCode =
      searchParams.get("error_code") ||
      hashParams.get("error_code") ||
      searchParams.get("error") ||
      hashParams.get("error");

    const errorDescription =
      searchParams.get("error_description") ||
      hashParams.get("error_description");

    if (errorCode || errorDescription) {
      return {
        code: errorCode,
        description: errorDescription
          ? decodeURIComponent(errorDescription.replace(/\+/g, " "))
          : null,
      };
    }
  } catch {
    // Ignore URL parsing errors
  }

  return null;
}

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [viewState, setViewState] = useState<ViewState>("checking");
  const viewStateRef = useRef(viewState);
  viewStateRef.current = viewState;
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let isMounted = true;

    // 1. Check URL parameters for explicit errors (e.g. otp_expired, access_denied)
    const urlError = getUrlAuthError();
    if (urlError) {
      let msg = "This password reset link is invalid or has expired. Please request a new link.";
      if (
        urlError.code === "otp_expired" ||
        urlError.description?.toLowerCase().includes("expired")
      ) {
        msg =
          "Your password reset link has expired or has already been used. Please request a new password reset link.";
      } else if (urlError.description) {
        msg = urlError.description;
      }
      setViewState("error");
      setErrorMessage(msg);
      return;
    }

    // 2. Listen to Supabase auth events
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!isMounted) return;

      if (
        event === "PASSWORD_RECOVERY" ||
        (session && (event === "SIGNED_IN" || event === "INITIAL_SESSION"))
      ) {
        if (session) {
          setViewState("ready");
          setErrorMessage(null);
        }
      } else if (event === "SIGNED_OUT" && viewStateRef.current !== "success") {
        // If we sign out and weren't expecting it (success), it might be an expired token
        setViewState("error");
        setErrorMessage("Your session has expired. Please request a new reset link.");
      }
    });

    // 3. Check current session
    supabase.auth.getSession().then(({ data: { session }, error }) => {
      if (!isMounted) return;

      if (error) {
        setViewState("error");
        setErrorMessage(error.message);
        return;
      }

      if (session) {
        setViewState("ready");
        setErrorMessage(null);
      } else {
        // No session yet. We don't set error immediately because onAuthStateChange 
        // might still be processing the URL parameters/hash.
        // We'll give it a moment via the listener above.
        // If after 3 seconds we still don't have a session, then we show error.
        const timeoutId = setTimeout(() => {
          if (isMounted) {
            setViewState((v) => (v === "checking" ? "error" : v));
            if (viewStateRef.current === "checking") {
              viewStateRef.current = "error";
              setErrorMessage(
                "No active password reset session was found. The link may have expired or already been used. Please request a new link."
              );
            }
          }
        }, 3000);
        return () => clearTimeout(timeoutId);
      }
      return () => {};
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (password.length < 6) {
      setFormError("Password must be at least 6 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setFormError("Passwords do not match. Please verify both fields.");
      return;
    }

    setBusy(true);

    // Verify session strictly before calling updateUser
    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession();

    if (sessionError || !session) {
      setBusy(false);
      setViewState("error");
      setErrorMessage(
        "Your password reset session has expired or is missing. Please request a new reset link."
      );
      toast.error("Auth session missing. Please request a new reset link.");
      return;
    }

    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);

    if (error) {
      setFormError(error.message);
      toast.error(error.message);
      return;
    }

    setViewState("success");
    toast.success("Password updated successfully. Please sign in with your new password.");

    // Sign out the recovery session cleanly so the user signs in with their new credentials
    try {
      await supabase.auth.signOut();
    } catch {
      // Ignore signout cleanup errors
    }

    setTimeout(() => {
      navigate({ to: "/login" });
    }, 2000);
  }

  return (
    <div className="py-12 sm:py-16">
      <Container>
        <div className="mx-auto max-w-md rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-card)] sm:p-8">
          <h1 className="font-display text-2xl font-extrabold">Choose a new password</h1>

          {viewState === "checking" && (
            <div className="mt-8 flex flex-col items-center justify-center py-8 text-center">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <p className="mt-4 text-sm text-muted-foreground">
                Verifying your password reset link…
              </p>
            </div>
          )}

          {viewState === "error" && (
            <div className="mt-6 space-y-5">
              <div className="flex items-start gap-3 rounded-xl border border-destructive/20 bg-destructive/10 p-4 text-destructive">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
                <p className="text-sm leading-relaxed">{errorMessage}</p>
              </div>
              <div className="space-y-2">
                <Link
                  to="/forgot-password"
                  className="inline-flex h-12 w-full items-center justify-center rounded-xl bg-primary text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
                >
                  Request a new reset link
                </Link>
                <Link
                  to="/login"
                  className="inline-flex h-12 w-full items-center justify-center rounded-xl border border-border text-sm font-medium transition-colors hover:bg-surface"
                >
                  Back to sign in
                </Link>
              </div>
            </div>
          )}

          {viewState === "success" && (
            <div className="mt-6 space-y-5 text-center">
              <div className="flex flex-col items-center justify-center rounded-xl border border-primary/20 bg-primary/10 p-6 text-primary">
                <CheckCircle2 className="h-10 w-10 text-primary" />
                <p className="mt-3 font-semibold">Password updated successfully!</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Redirecting to the sign-in page…
                </p>
              </div>
              <Link
                to="/login"
                className="inline-flex h-12 w-full items-center justify-center rounded-xl bg-primary text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
              >
                Sign in now
              </Link>
            </div>
          )}

          {viewState === "ready" && (
            <>
              <p className="mt-2 text-sm text-muted-foreground">
                Enter your new password below. It must be at least 6 characters long.
              </p>

              {formError && (
                <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <form onSubmit={onSubmit} className="mt-6 space-y-4">
                <div>
                  <label htmlFor="password" className="mb-1.5 block text-sm font-medium">
                    New password
                  </label>
                  <input
                    id="password"
                    type="password"
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="h-12 w-full rounded-xl border border-input bg-background px-4 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                </div>

                <div>
                  <label htmlFor="confirmPassword" className="mb-1.5 block text-sm font-medium">
                    Confirm new password
                  </label>
                  <input
                    id="confirmPassword"
                    type="password"
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat new password"
                    className="h-12 w-full rounded-xl border border-input bg-background px-4 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="h-12 w-full rounded-xl bg-primary text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
                >
                  {busy ? "Saving new password…" : "Save new password"}
                </button>
              </form>

              <p className="mt-5 text-center text-sm">
                <Link to="/login" className="text-muted-foreground hover:text-foreground">
                  Cancel and back to sign in
                </Link>
              </p>
            </>
          )}
        </div>
      </Container>
    </div>
  );
}
