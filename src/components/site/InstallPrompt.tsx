import { useEffect, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { Share, X } from "lucide-react";

import { BagMark } from "@/components/site/BagMark";
import {
  canInstallNow,
  isIosManualInstall,
  isStandalone,
  onInstallChange,
  promptInstall,
  rememberDismissed,
  wasDismissed,
} from "@/lib/install";

/** A friendly "Get the iAURA app" card. It shows a few seconds after the visitor arrives. */
export function InstallPrompt() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [ready, setReady] = useState(false);
  const [canInstall, setCanInstall] = useState(false);
  const [ios, setIos] = useState(false);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    if (isStandalone() || wasDismissed()) return;
    setIos(isIosManualInstall());
    setCanInstall(canInstallNow());
    const off = onInstallChange(() => setCanInstall(canInstallNow()));
    const t = window.setTimeout(() => setReady(true), 7000);
    return () => {
      off();
      window.clearTimeout(t);
    };
  }, []);

  // Never interrupt staff work or someone paying.
  const quietPage = path.startsWith("/admin") || path.startsWith("/checkout");
  if (!ready || hidden || quietPage || (!canInstall && !ios)) return null;

  const close = (days: number) => {
    rememberDismissed(days);
    setHidden(true);
  };

  return (
    <div
      role="dialog"
      aria-label="Get the iAURA app"
      className="fixed inset-x-3 top-3 z-[60] mx-auto max-w-md animate-in fade-in slide-in-from-top-4 rounded-2xl border border-border bg-background p-4 shadow-[var(--shadow-lift)] md:left-auto md:right-4 md:mx-0"
    >
      <button
        type="button"
        onClick={() => close(14)}
        aria-label="Close"
        className="absolute right-2 top-2 rounded-full p-1 text-muted-foreground hover:bg-muted"
      >
        <X className="size-4" />
      </button>
      <div className="flex items-start gap-3 pr-6">
        <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-surface ring-1 ring-border">
          <BagMark className="size-8" />
        </span>
        <div className="min-w-0">
          <p className="font-semibold leading-tight">Get the iAURA app</p>
          {canInstall ? (
            <p className="mt-0.5 text-sm text-muted-foreground">
              Shop faster from your home screen. It's free and takes a few seconds.
            </p>
          ) : (
            <p className="mt-0.5 text-sm text-muted-foreground">
              Tap <Share className="mx-0.5 -mt-0.5 inline size-4 text-primary" aria-label="Share" /> at the
              bottom of your browser, then choose <strong>Add to Home Screen</strong>.
            </p>
          )}
        </div>
      </div>
      <div className="mt-3 flex gap-2">
        {canInstall ? (
          <button
            type="button"
            onClick={async () => {
              const accepted = await promptInstall();
              close(accepted ? 3650 : 14);
            }}
            className="h-10 flex-1 rounded-xl bg-primary text-sm font-semibold text-primary-foreground"
          >
            Install app
          </button>
        ) : (
          <button
            type="button"
            onClick={() => close(30)}
            className="h-10 flex-1 rounded-xl bg-primary text-sm font-semibold text-primary-foreground"
          >
            Got it
          </button>
        )}
        <button type="button" onClick={() => close(14)} className="h-10 rounded-xl px-4 text-sm text-muted-foreground hover:bg-muted">
          Not now
        </button>
      </div>
    </div>
  );
}
