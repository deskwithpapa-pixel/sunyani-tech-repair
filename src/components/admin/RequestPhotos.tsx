import { useState } from "react";
import { ImageOff } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

type RequestPhotosProps = {
  urls?: string[] | null | undefined;
  label?: string;
};

export function RequestPhotos({ urls, label = "Customer photos" }: RequestPhotosProps) {
  const [activeUrl, setActiveUrl] = useState<string | null>(null);
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});

  const photos = (urls ?? []).filter(
    (url): url is string => typeof url === "string" && url.trim().length > 0,
  );
  if (photos.length === 0) return null;

  return (
    <div className="mt-3">
      <p className="mb-2 text-xs font-medium text-muted-foreground">
        {label} ({photos.length})
      </p>
      <div className="grid w-full max-w-md grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
        {photos.map((url, index) => (
          <div
            key={`${url}-${index}`}
            className="relative aspect-square overflow-hidden rounded-xl border bg-muted"
          >
            {failedUrls[url] ? (
              <div className="flex size-full flex-col items-center justify-center gap-1 p-2 text-center text-[10px] text-muted-foreground">
                <ImageOff className="h-5 w-5" aria-hidden="true" />
                <span>Image unavailable</span>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setActiveUrl(url)}
                className="group size-full cursor-zoom-in"
                aria-label={`Enlarge customer photo ${index + 1}`}
              >
                <img
                  src={url}
                  alt={`Customer photo ${index + 1}`}
                  loading="lazy"
                  decoding="async"
                  className="size-full object-cover transition-transform duration-200 group-hover:scale-105"
                  onError={() => setFailedUrls((prev) => ({ ...prev, [url]: true }))}
                />
              </button>
            )}
          </div>
        ))}
      </div>

      <Dialog open={activeUrl !== null} onOpenChange={(open) => !open && setActiveUrl(null)}>
        <DialogContent className="max-w-4xl p-2 sm:p-3">
          <DialogTitle className="sr-only">Customer photo</DialogTitle>
          {activeUrl && !failedUrls[activeUrl] ? (
            <img
              src={activeUrl}
              alt="Customer photo enlarged"
              className="mx-auto max-h-[80vh] w-auto max-w-full rounded object-contain"
              onError={() => setFailedUrls((prev) => ({ ...prev, [activeUrl]: true }))}
            />
          ) : (
            <p className="p-6 text-center text-sm text-muted-foreground">
              This image could not be loaded.
            </p>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
