import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Loader2, MessageCircle, Search, Wrench } from "lucide-react";
import { Container, Section } from "@/components/site/Section";
import { BUSINESS, whatsappLink } from "@/lib/site";
import { REQUEST_STEPS, REQUEST_STATUS_LABEL, myRequestsQuery, trackRequestQuery } from "@/lib/requests";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/track-repair")({
  head: () => ({
    meta: [
      { title: "Track Your Repair — iAURA Mobile, Sunyani" },
      {
        name: "description",
        content: "Follow the progress of your phone repair at iAURA Mobile in Sunyani, Ghana with your tracking code.",
      },
      { property: "og:title", content: "Track Your Repair — iAURA Mobile" },
      { property: "og:description", content: "Follow your repair at iAURA Mobile with your tracking code." },
    ],
  }),
  component: TrackRepairPage,
});

function Progress({ status }: { status: string }) {
  if (status === "cancelled" || status === "declined") {
    return (
      <p className="mt-4 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
        This request was {status}. Contact us if you think this is a mistake.
      </p>
    );
  }
  const idx = REQUEST_STEPS.indexOf(status as (typeof REQUEST_STEPS)[number]);
  return (
    <ol className="mt-6 space-y-0">
      {REQUEST_STEPS.map((step, i) => {
        const done = i <= idx;
        return (
          <li key={step} className="flex gap-3">
            <div className="flex flex-col items-center">
              <span className={`grid size-7 shrink-0 place-items-center rounded-full border text-xs font-bold ${done ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-muted-foreground"}`}>
                {done ? <CheckCircle2 className="size-4" /> : i + 1}
              </span>
              {i < REQUEST_STEPS.length - 1 && <span className={`w-px flex-1 ${i < idx ? "bg-primary" : "bg-border"}`} />}
            </div>
            <p className={`pb-5 pt-1 text-sm ${done ? "font-semibold" : "text-muted-foreground"}`}>
              {REQUEST_STATUS_LABEL[step]}
            </p>
          </li>
        );
      })}
    </ol>
  );
}

function TrackRepairPage() {
  const { user, loading } = useAuth();
  const [code, setCode] = useState("");
  const [searched, setSearched] = useState("");

  const result = useQuery({
    ...trackRequestQuery("repair", searched),
    enabled: Boolean(user && searched),
  });
  const mine = useQuery({
    ...myRequestsQuery("repair", user?.id ?? ""),
    enabled: Boolean(user),
  });

  function onSearch(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSearched(code.trim().toUpperCase());
  }

  if (loading) {
    return <div className="flex justify-center py-24"><Loader2 className="size-6 animate-spin" /></div>;
  }

  if (!user) {
    return (
      <Section>
        <div className="mx-auto max-w-xl text-center">
          <Wrench className="mx-auto size-10 text-primary" />
          <h1 className="mt-4 font-display text-3xl font-extrabold">Track your repair</h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Sign in to follow your repair with your tracking code — or message us with your name and
            device and we'll tell you exactly where it stands.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link to="/login" className="rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground">
              Sign in
            </Link>
            <a href={whatsappLink("Hello iAURA Mobile, I'd like an update on my repair.")} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-brand-green px-6 py-3 text-sm font-semibold text-brand-green-foreground">
              <MessageCircle className="size-4" /> WhatsApp us
            </a>
          </div>
        </div>
      </Section>
    );
  }

  const found = result.data;

  return (
    <>
      <div className="border-b border-border bg-surface">
        <Container className="py-12 sm:py-16">
          <nav aria-label="Breadcrumb" className="text-xs text-muted-foreground">
            <Link to="/" className="hover:text-foreground">Home</Link> <span aria-hidden="true">/</span> Track repair
          </nav>
          <h1 className="mt-3 font-display text-3xl font-extrabold sm:text-4xl">Track your repair</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Enter the tracking code from your repair request (it starts with RP-).
          </p>
        </Container>
      </div>

      <Section>
        <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr]">
          <div>
            <form onSubmit={onSearch} className="flex gap-2">
              <input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="e.g. RP-1A2B3C4D"
                aria-label="Tracking code"
                className="h-12 flex-1 rounded-xl border border-input bg-background px-4 font-mono text-sm uppercase outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
              <button type="submit" className="inline-flex h-12 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground">
                <Search className="size-4" /> Track
              </button>
            </form>

            {result.isFetching && <div className="mt-6 h-40 animate-pulse rounded-2xl bg-muted" />}
            {result.isError && <p role="alert" className="mt-6 text-sm text-destructive">Could not look up that code. Please try again.</p>}
            {searched && !result.isFetching && !found && !result.isError && (
              <p className="mt-6 rounded-2xl border bg-card p-6 text-sm text-muted-foreground">
                No repair found with code <span className="font-mono font-bold text-foreground">{searched}</span>.
                Check the code and try again, or message us on WhatsApp.
              </p>
            )}
            {found && (
              <article className="mt-6 rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-card)]">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-mono font-bold">{found.tracking_code}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {found.device_brand} {found.device_model}
                      {found.issue ? ` · ${found.issue}` : ""}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Submitted {new Date(found.created_at).toLocaleDateString("en-GH", { day: "numeric", month: "long", year: "numeric" })}
                    </p>
                  </div>
                  <span className="rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">
                    {REQUEST_STATUS_LABEL[found.status]}
                  </span>
                </div>
                <Progress status={found.status} />
              </article>
            )}
          </div>

          <aside className="space-y-4">
            <div className="rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-card)]">
              <h2 className="text-base font-semibold">Your repairs</h2>
              {mine.isLoading && <div className="mt-3 h-20 animate-pulse rounded-xl bg-muted" />}
              {mine.data?.length === 0 && (
                <p className="mt-2 text-sm text-muted-foreground">You haven't submitted any repairs yet.</p>
              )}
              <ul className="mt-3 space-y-2">
                {mine.data?.map((r) => (
                  <li key={r.id}>
                    <button
                      type="button"
                      onClick={() => { setCode(r.tracking_code); setSearched(r.tracking_code); }}
                      className="w-full rounded-xl border border-border px-4 py-3 text-left text-sm transition-colors hover:border-primary"
                    >
                      <span className="font-mono font-bold">{r.tracking_code}</span>
                      <span className="ml-2 text-muted-foreground">{r.device_brand} {r.device_model}</span>
                      <span className="mt-1 block text-xs font-medium text-primary">{REQUEST_STATUS_LABEL[r.status]}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-card)]">
              <h2 className="text-base font-semibold">Need help?</h2>
              <p className="mt-2 text-sm text-muted-foreground">Call or message us with your tracking code.</p>
              <div className="mt-4 flex flex-col gap-2">
                <a href={`tel:${BUSINESS.phoneTel}`} className="rounded-xl border border-border px-4 py-3 text-center text-sm font-semibold transition-colors hover:bg-surface">
                  Call {BUSINESS.phoneDisplay}
                </a>
                <a href={whatsappLink("Hello iAURA Mobile, I'd like an update on my repair.")} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-green px-4 py-3 text-sm font-semibold text-brand-green-foreground">
                  <MessageCircle className="size-4" /> WhatsApp
                </a>
              </div>
            </div>
          </aside>
        </div>
      </Section>
    </>
  );
}
