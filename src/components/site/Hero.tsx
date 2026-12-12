import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

/**
 * Homepage hero. Pure CSS depth effect (no images, no 3D library) so it loads
 * fast on slow connections. The floating devices are hidden on phones so that
 * products stay close to the top of the page.
 */
export function Hero() {
  return (
    <section aria-label="Welcome to iAURA" className="bg-slate-950 text-white">
      <div
        className="relative overflow-hidden"
        style={{
          background:
            "radial-gradient(70% 90% at 85% 20%, color-mix(in oklab, var(--brand-green) 22%, transparent), transparent 70%), radial-gradient(80% 100% at 0% 100%, color-mix(in oklab, var(--brand-purple) 70%, transparent), transparent 70%)",
        }}
      >
        <div className="mx-auto flex max-w-7xl flex-col items-center gap-10 px-5 py-9 sm:px-8 md:flex-row md:py-16">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-green">
              iAURA · Sunyani, Ghana
            </p>
            <h1 className="mt-3 font-display text-[2.4rem] font-extrabold leading-[1.04] tracking-tight sm:text-5xl md:text-6xl lg:text-7xl">
              Shop Smarter,
              <br />
              <span className="text-brand-green">Live Better.</span>
            </h1>
            <p className="mt-4 max-w-md text-[0.95rem] text-white/80 sm:text-lg">
              Phones, accessories and repairs, all in one place in Sunyani.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 rounded-xl bg-brand-green px-6 py-3.5 text-sm font-bold text-brand-green-foreground transition-[filter] hover:brightness-110 sm:text-base"
              >
                Shop now <ArrowRight className="size-4" />
              </Link>
              <Link
                to="/repairs"
                className="inline-flex items-center rounded-xl border border-white/40 px-6 py-3.5 text-sm font-semibold transition-colors hover:bg-white/10 sm:text-base"
              >
                Book a repair
              </Link>
            </div>
          </div>

          <div
            aria-hidden="true"
            className="hero-scene hidden min-w-0 flex-1 justify-center md:flex"
          >
            <div className="hero-stage relative h-[480px] w-[460px] max-w-full">
              <div className="hero-float-b absolute left-2 top-36 h-60 w-36 rounded-[26px] bg-gradient-to-br from-brand-green to-emerald-700 shadow-2xl [transform:translateZ(-60px)]">
                <span className="absolute left-4 top-5 h-2.5 w-3/4 rounded bg-slate-950/50" />
                <span className="absolute bottom-5 left-4 font-display text-sm font-extrabold text-slate-950">
                  Power
                </span>
              </div>
              <div className="hero-float-a absolute left-32 top-8 h-[420px] w-52 rounded-[40px] border-2 border-white/15 bg-gradient-to-br from-zinc-800 to-slate-950 shadow-2xl [transform:translateZ(60px)]">
                <span className="absolute inset-3.5 rounded-[28px] bg-gradient-to-b from-fuchsia-600/80 via-brand-purple to-slate-950" />
                <span className="absolute left-1/2 top-5 h-4 w-16 -translate-x-1/2 rounded-full bg-slate-950" />
                <span className="absolute inset-x-0 top-36 text-center font-display text-3xl font-extrabold">
                  i<span className="text-brand-green">AURA</span>
                </span>
              </div>
              <div className="hero-float-c absolute left-72 top-56 h-44 w-36 rounded-[34px] bg-gradient-to-br from-white to-purple-200 shadow-2xl [transform:translateZ(130px)]">
                <span className="absolute inset-4 grid place-items-center rounded-[22px] bg-slate-950 font-display text-3xl font-extrabold text-brand-green">
                  9:41
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
