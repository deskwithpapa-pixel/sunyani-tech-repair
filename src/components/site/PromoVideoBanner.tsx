import { cn } from "@/lib/utils";

export function PromoVideoBanner({ className }: { className?: string }) {
  return (
    <div className={cn("relative overflow-hidden rounded-2xl border bg-card shadow-lg aspect-video", className)}>
      <video
        src="/videos/ADS%201.mp4"
        autoPlay
        muted
        playsInline
        loop
        controls
        preload="metadata"
        className="size-full object-cover"
      >
        <source src="/videos/ADS%201.mp4" type="video/mp4" />
        Your browser does not support the video tag.
      </video>

      {/* Solid mask to completely hide bottom-right watermark */}
      <div className="pointer-events-none absolute bottom-0 right-0 z-20 h-16 w-40 bg-[#0f1026] flex items-center justify-center">
        <span className="font-display font-bold text-xs text-white">iAURA Mobile</span>
      </div>
    </div>
  );
}
