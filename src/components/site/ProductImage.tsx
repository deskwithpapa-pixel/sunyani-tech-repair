import { useEffect, useState } from "react";
import { ImageIcon } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Product imagery with a guaranteed fallback.
 *
 * Renders the image when a usable URL exists and swaps in a styled
 * placeholder when the image is missing or fails to load, so no product card
 * ever renders an empty/ broken image box.
 */
export function ProductImage({
  src,
  alt,
  className,
  placeholderClassName,
  loading = "lazy",
}: {
  src?: string | null;
  alt: string;
  className?: string;
  placeholderClassName?: string;
  loading?: "lazy" | "eager";
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <span
        role="img"
        aria-label={alt}
        className={cn(
          "grid size-full place-items-center bg-surface text-muted-foreground",
          placeholderClassName,
        )}
      >
        <ImageIcon className="size-8" aria-hidden="true" />
      </span>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      onError={() => setFailed(true)}
      className={cn("size-full object-cover", className)}
    />
  );
}
