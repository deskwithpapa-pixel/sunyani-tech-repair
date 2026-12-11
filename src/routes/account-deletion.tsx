import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, CheckCircle2, Mail, ShieldCheck, Trash2 } from "lucide-react";

import { Container, Section } from "@/components/site/Section";
import { BUSINESS } from "@/lib/site";

const DELETION_EMAIL = BUSINESS.email;
const DELETION_EMAIL_HREF = `mailto:${DELETION_EMAIL}?subject=${encodeURIComponent(
  "Account deletion request",
)}`;

const REQUEST_CHECKLIST = [
  "The full name on the account.",
  "The email address used to register or sign in.",
  "The phone number associated with the account, where available.",
  "Any order number, repair tracking code, trade-in reference, or sell request reference that can help us locate your records.",
  "Whether you want the whole account deleted or only specific personal information removed.",
];

export const Route = createFileRoute("/account-deletion")({
  head: () => ({
    meta: [
      { title: "Account Deletion — iAURA Mobile" },
      {
        name: "description",
        content:
          "Request permanent deletion of your iAURA Mobile account and learn how associated personal information and retained records are handled.",
      },
      { property: "og:title", content: "Account Deletion — iAURA Mobile" },
      {
        property: "og:description",
        content:
          "How to delete your iAURA Mobile account in the app or request permanent deletion by email.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AccountDeletionPage,
});

function AccountDeletionPage() {
  return (
    <>
      <div className="border-b border-border bg-surface">
        <Container className="py-12 sm:py-16">
          <nav aria-label="Breadcrumb" className="text-xs text-muted-foreground">
            <Link to="/" className="hover:text-foreground">
              Home
            </Link>{" "}
            <span aria-hidden="true">/</span> Account deletion
          </nav>

          <div className="mt-3 grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-end">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">Privacy</p>
              <h1 className="mt-2 font-display text-3xl font-extrabold sm:text-4xl">
                Delete your account
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
                You can permanently delete your iAURA Mobile account in the app. If you cannot sign
                in or no longer have access to the account, you can ask us to delete it by email.
              </p>
            </div>

            <div className="rounded-2xl border border-destructive/25 bg-destructive/5 p-4 text-sm text-muted-foreground">
              <p className="flex items-center gap-2 font-semibold text-destructive">
                <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
                Deletion is permanent
              </p>
              <p className="mt-2 leading-relaxed">
                Once your account is deleted, it cannot be restored and you will no longer be able
                to sign in with it.
              </p>
            </div>
          </div>
        </Container>
      </div>

      <Section>
        <div className="grid gap-6 lg:grid-cols-2">
          <section
            aria-labelledby="in-app-deletion"
            className="rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-card)] sm:p-8"
          >
            <div className="flex items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-destructive/10 text-destructive">
                <Trash2 className="size-5" aria-hidden="true" />
              </span>
              <h2 id="in-app-deletion" className="font-display text-xl font-bold">
                Delete in the app
              </h2>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              If you can still sign in, use the account dashboard to delete your account without
              contacting us.
            </p>
            <ol className="mt-5 space-y-3 text-sm text-muted-foreground">
              <li className="flex gap-3">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-surface text-xs font-bold text-foreground">
                  1
                </span>
                <span>
                  Sign in and open your{" "}
                  <Link
                    to="/dashboard"
                    className="font-semibold text-primary underline underline-offset-4"
                  >
                    account dashboard
                  </Link>
                  .
                </span>
              </li>
              <li className="flex gap-3">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-surface text-xs font-bold text-foreground">
                  2
                </span>
                <span>
                  In the <strong className="text-foreground">Danger Zone</strong>, select{" "}
                  <strong className="text-foreground">Delete Account</strong>.
                </span>
              </li>
              <li className="flex gap-3">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-surface text-xs font-bold text-foreground">
                  3
                </span>
                <span>
                  Verify your password and type <strong className="text-foreground">DELETE</strong>{" "}
                  to confirm. You will be signed out after the account is deleted.
                </span>
              </li>
            </ol>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/login"
                className="inline-flex items-center justify-center rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Sign in
              </Link>
              <Link
                to="/dashboard"
                className="inline-flex items-center justify-center rounded-xl border border-border px-5 py-2.5 text-sm font-semibold transition-colors hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Open dashboard
              </Link>
            </div>
            <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
              If you cannot sign in or no longer have access to the account, use the email request
              below.
            </p>
          </section>

          <section
            aria-labelledby="email-deletion"
            className="rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-card)] sm:p-8"
          >
            <div className="flex items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
                <Mail className="size-5" aria-hidden="true" />
              </span>
              <h2 id="email-deletion" className="font-display text-xl font-bold">
                Request deletion by email
              </h2>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              Send your request from the email address linked to your account where possible. If you
              no longer have access to that email address, tell us in your message.
            </p>
            <a
              href={DELETION_EMAIL_HREF}
              className="mt-6 inline-flex max-w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-center text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Mail className="size-4 shrink-0" aria-hidden="true" />
              <span className="break-all">{DELETION_EMAIL}</span>
            </a>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              Use the subject “Account deletion request”. We do not promise a fixed completion time
              on this page. We will review your request after we receive the information needed to
              identify the account.
            </p>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              You can also make a privacy request, including access or correction, using the process
              in our Privacy Policy.
            </p>
          </section>
        </div>
      </Section>

      <Section muted>
        <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <section
            aria-labelledby="request-details"
            className="rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-card)] sm:p-8"
          >
            <h2 id="request-details" className="font-display text-xl font-bold">
              What to include in your request
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              This helps us find the right account and avoid deleting the wrong records.
            </p>
            <ul className="mt-5 space-y-3 text-sm text-muted-foreground">
              {REQUEST_CHECKLIST.map((item) => (
                <li key={item} className="flex gap-3">
                  <CheckCircle2
                    className="mt-0.5 size-4 shrink-0 text-brand-green"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>

          <section
            aria-labelledby="identity-verification"
            className="rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-card)] sm:p-8"
          >
            <div className="flex items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-green/10 text-brand-green">
                <ShieldCheck className="size-5" aria-hidden="true" />
              </span>
              <h2 id="identity-verification" className="font-display text-xl font-bold">
                Identity verification
              </h2>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              We may ask you to verify that you control the email address or phone number associated
              with the account, or provide other information needed to identify it. This protects
              your account and helps prevent unauthorised deletion.
            </p>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              If we cannot verify the request, we may not be able to complete it.
            </p>
          </section>
        </div>
      </Section>

<Section>
        <div className="max-w-3xl">
          <h2 className="font-display text-2xl font-bold">What happens to your information</h2>
          <div className="mt-4 space-y-4 text-sm leading-relaxed text-muted-foreground">
            <p>
              When you request account deletion, the following happens in order:
            </p>
            <ol className="list-decimal list-inside space-y-2">
              <li><strong>Deletion requested:</strong> A durable deletion record is created and your account is blocked from new activity.</li>
              <li><strong>Database preservation:</strong> Your personal data (profile, addresses, wishlist, reviews) is deleted. Business records are <em>preserved with your identity detached</em> — orders, submitted repair/trade-in/sell requests, photos, policy acceptances, affiliate history, and referral records remain but are no longer linked to your account.</li>
              <li><strong>Authentication deletion:</strong> Your Supabase Auth account is permanently removed. You can no longer sign in.</li>
              <li><strong>Completion:</strong> The deletion status is marked complete. The status record survives for audit purposes.</li>
            </ol>
            <p>
              <strong>Preserved records (identity detached):</strong> Orders and order items, submitted repair/trade-in/sell requests and their photos, policy acceptance evidence, affiliate commissions and clicks, referral history.
            </p>
            <p>
              <strong>Deleted personal data:</strong> Profile, addresses, wishlist items, reviews, user roles, upload sessions.
            </p>
            <p>
              <strong>Never deleted by email matching:</strong> Contact messages, requests, or any records are never deleted solely because they contain your email address.
            </p>
          </div>

          <div className="mt-8 rounded-2xl border border-border bg-card p-6 text-sm leading-relaxed text-muted-foreground shadow-[var(--shadow-card)]">
            <p>
              For more information about how we handle personal information, read our{" "}
              <Link
                to="/privacy"
                className="font-semibold text-primary underline underline-offset-4"
              >
                Privacy Policy
              </Link>{" "}
              and{" "}
              <Link to="/terms" className="font-semibold text-primary underline underline-offset-4">
                Terms & Conditions
              </Link>
              .
            </p>
          </div>
        </div>
      </Section>
    </>
  );
}
