import { useState, type SyntheticEvent } from "react";
import { VideoOff } from "lucide-react";
import { cn } from "@/lib/utils";

const VIDEO_SRC = "/videos/ADS%201.mp4";

export function PromoVideoBanner({ className }: { className?: string }) {
  const [hasError, setHasError] = useState(false);

  const handleVideoError = (event: SyntheticEvent<HTMLVideoElement>) => {
    console.error("Video load error:", event);
    setHasError(true);
  };

  return (
    <div className={cn("relative overflow-hidden rounded-2xl border bg-card shadow-lg aspect-video", className)}>
      {hasError ? (
        <div className="flex size-full flex-col items-center justify-center gap-3 bg-[#0f1026] px-6 text-center">
          <VideoOff className="size-10 text-brand-green" aria-hidden="true" />
          <div>
            <p className="font-display text-base font-bold text-white">Promo video unavailable</p>
            <p className="mt-1 text-sm text-white/70">
              Please check back later or contact us for our latest offers.
            </p>
          </div>
        </div>
      ) : (
        <video
          src={VIDEO_SRC}
          autoPlay
          muted
          playsInline
          loop
          controls
          preload="metadata"
          onError={handleVideoError}
          className="size-full object-cover"
        >
          Your browser does not support the video tag.
        </video>
      )}

      {hasError ? null : (
        <div className="pointer-events-none absolute bottom-0 right-0 z-20 h-16 w-40 bg-[#0f1026] flex items-center justify-center">
          <span className="font-display font-bold text-xs text-white">iAURA Mobile</span>
        </div>
      )}
    </div>
  );
}
