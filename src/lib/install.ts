// Lets visitors add iAURA to their home screen. This file runs as soon as the page loads, because
// Chrome announces "this site can be installed" very early, before the rest of the page is ready.

type InstallEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

let deferred: InstallEvent | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault(); // we show our own button instead of Chrome's mini bar
    deferred = e as InstallEvent;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    rememberDismissed(3650);
    notify();
  });
}

export const canInstallNow = () => deferred !== null;

export function onInstallChange(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export async function promptInstall(): Promise<boolean> {
  if (!deferred) return false;
  const ev = deferred;
  deferred = null; // a browser event can be used only once
  notify();
  await ev.prompt();
  const choice = await ev.userChoice;
  return choice.outcome === "accepted";
}

export function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return window.matchMedia("(display-mode: standalone)").matches || nav.standalone === true;
}

/** iPhone/iPad outside in-app browsers (Facebook, Instagram...), where "Add to Home Screen" is by hand. */
export function isIosManualInstall(): boolean {
  if (typeof window === "undefined") return false;
  const ua = window.navigator.userAgent;
  const ios = /iphone|ipad|ipod/i.test(ua) || (window.navigator.platform === "MacIntel" && window.navigator.maxTouchPoints > 1);
  const inApp = /FBAN|FBAV|Instagram|Line\/|TikTok|Snapchat/i.test(ua);
  return ios && !inApp;
}

const KEY = "iaura.installDismissedUntil";

export function wasDismissed(): boolean {
  try {
    return Date.now() < Number(window.localStorage.getItem(KEY) ?? 0);
  } catch {
    return false;
  }
}

/** Hide the prompt for a number of days. Used for "Not now" and after installing. */
export function rememberDismissed(days: number) {
  try {
    window.localStorage.setItem(KEY, String(Date.now() + days * 86400000));
  } catch {
    /* private mode: ignore */
  }
}
