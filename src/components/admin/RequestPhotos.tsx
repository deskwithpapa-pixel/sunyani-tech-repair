import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ImageOff } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

const BUCKET = "request-attachments";
const SIGNED_URL_TTL_SECONDS = 10 * 60;
const REFRESH_BEFORE_EXPIRY_MS = 30_000;
const MAX_REFRESH_ATTEMPTS = 2;
const MAX_SIGNING_ATTEMPTS = 3;
const SIGNING_RETRY_DELAY_MS = 2_000;

type SignedPhoto = {
  url: string;
  expiresAt: number;
};

const isDirectImageUrl = (value: string) => /^(?:https?:\/\/|blob:|data:)/i.test(value);

type RequestPhotosProps = {
  urls?: string[] | null | undefined;
  label?: string;
};

export function RequestPhotos({ urls, label = "Customer photos" }: RequestPhotosProps) {
  const [activePhoto, setActivePhoto] = useState<string | null>(null);
  const [failedPhotos, setFailedPhotos] = useState<Record<string, boolean>>({});
  const [signedPhotos, setSignedPhotos] = useState<Record<string, SignedPhoto>>({});
  const [signingRetryToken, setSigningRetryToken] = useState(0);
  const signedPhotosRef = useRef<Record<string, SignedPhoto>>({});
  const refreshingRef = useRef<Set<string>>(new Set());
  const retryCountRef = useRef<Record<string, number>>({});
  const signingAttemptsRef = useRef<Record<string, number>>({});
  const mountedRef = useRef(true);
  const pathsRef = useRef<string[]>([]);

  const photos = useMemo(
    () =>
      (urls ?? []).filter((url): url is string => typeof url === "string" && url.trim().length > 0),
    [urls],
  );
  const storagePaths = useMemo(() => photos.filter((photo) => !isDirectImageUrl(photo)), [photos]);
  const storagePathKey = storagePaths.join("\u0000");

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    pathsRef.current = storagePaths;
  }, [storagePaths]);

  const markFailed = useCallback((keys: string[]) => {
    if (keys.length === 0) return;
    setFailedPhotos((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const key of keys) {
        if (!next[key]) {
          next[key] = true;
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, []);

  const handleSigningFailure = useCallback(
    (paths: string[]) => {
      if (paths.length === 0) return;

      const exhausted: string[] = [];
      let retryable = false;

      for (const path of paths) {
        const attempts = (signingAttemptsRef.current[path] ?? 0) + 1;
        signingAttemptsRef.current[path] = attempts;

        if (attempts < MAX_SIGNING_ATTEMPTS) retryable = true;
        else exhausted.push(path);
      }

      if (exhausted.length > 0) {
        for (const path of exhausted) delete signingAttemptsRef.current[path];
        markFailed(exhausted);
      }

      if (retryable && mountedRef.current) {
        setSigningRetryToken((token) => token + 1);
      }
    },
    [markFailed],
  );

  const loadSignedUrls = useCallback(
    async (requestedPaths: string[]) => {
      const pending = Array.from(
        new Set(
          requestedPaths.filter(
            (path) =>
              path.length > 0 && !isDirectImageUrl(path) && !refreshingRef.current.has(path),
          ),
        ),
      );
      if (pending.length === 0) return;

      for (const path of pending) refreshingRef.current.add(path);

      try {
        const { data, error } = await supabase.storage
          .from(BUCKET)
          .createSignedUrls(pending, SIGNED_URL_TTL_SECONDS);

        if (!mountedRef.current) return;

        if (error) {
          handleSigningFailure(pending);
          return;
        }

        const now = Date.now();
        const updates: Record<string, SignedPhoto> = {};
        const failures: string[] = [];

        for (const item of data ?? []) {
          if (!item.path) continue;
          if (item.signedUrl) {
            updates[item.path] = {
              url: item.signedUrl,
              expiresAt: now + SIGNED_URL_TTL_SECONDS * 1000,
            };
          } else {
            failures.push(item.path);
          }
        }

        for (const path of pending) {
          if (!updates[path] && !failures.includes(path)) failures.push(path);
        }

        for (const path of Object.keys(updates)) delete signingAttemptsRef.current[path];

        if (Object.keys(updates).length > 0) {
          const next = { ...signedPhotosRef.current, ...updates };
          signedPhotosRef.current = next;
          setSignedPhotos(next);
          setFailedPhotos((prev) => {
            const nextFailed = { ...prev };
            for (const path of Object.keys(updates)) delete nextFailed[path];
            return nextFailed;
          });
        }

        for (const path of failures) delete signingAttemptsRef.current[path];
        markFailed(failures);
      } catch {
        if (mountedRef.current) handleSigningFailure(pending);
      } finally {
        for (const path of pending) refreshingRef.current.delete(path);
      }
    },
    [handleSigningFailure, markFailed],
  );

  useEffect(() => {
    const now = Date.now();
    const pending = pathsRef.current.filter((path) => {
      const signed = signedPhotosRef.current[path];
      return !signed || signed.expiresAt - now <= REFRESH_BEFORE_EXPIRY_MS;
    });
    if (pending.length > 0) void loadSignedUrls(pending);
  }, [storagePathKey, loadSignedUrls]);

  useEffect(() => {
    if (signingRetryToken === 0) return;

    const timer = window.setTimeout(() => {
      if (!mountedRef.current) return;

      const due = pathsRef.current.filter((path) => {
        if (isDirectImageUrl(path)) return false;
        const attempts = signingAttemptsRef.current[path] ?? 0;
        return attempts > 0 && attempts < MAX_SIGNING_ATTEMPTS;
      });

      if (due.length > 0) void loadSignedUrls(due);
    }, SIGNING_RETRY_DELAY_MS);

    return () => window.clearTimeout(timer);
  }, [loadSignedUrls, signingRetryToken]);

  useEffect(() => {
    const expiries = pathsRef.current
      .map((path) => signedPhotos[path]?.expiresAt)
      .filter((expiry): expiry is number => typeof expiry === "number" && expiry > Date.now());

    if (expiries.length === 0) return;

    const delay = Math.max(5_000, Math.min(...expiries) - Date.now() - REFRESH_BEFORE_EXPIRY_MS);
    const timer = window.setTimeout(() => {
      const now = Date.now();
      const due = pathsRef.current.filter((path) => {
        const signed = signedPhotosRef.current[path];
        return !signed || signed.expiresAt - now <= REFRESH_BEFORE_EXPIRY_MS;
      });
      if (due.length > 0) void loadSignedUrls(due);
    }, delay);

    return () => window.clearTimeout(timer);
  }, [signedPhotos, loadSignedUrls]);

  const handleImageLoad = useCallback((photo: string) => {
    retryCountRef.current[photo] = 0;
    setFailedPhotos((prev) => {
      if (!prev[photo]) return prev;
      const next = { ...prev };
      delete next[photo];
      return next;
    });
  }, []);

  const handleImageError = useCallback(
    (photo: string) => {
      if (isDirectImageUrl(photo)) {
        markFailed([photo]);
        return;
      }

      const attempts = (retryCountRef.current[photo] ?? 0) + 1;
      retryCountRef.current[photo] = attempts;
      if (attempts > MAX_REFRESH_ATTEMPTS) {
        markFailed([photo]);
        return;
      }

      void loadSignedUrls([photo]);
    },
    [loadSignedUrls, markFailed],
  );

  if (photos.length === 0) return null;

  const getPhotoSrc = (photo: string) =>
    isDirectImageUrl(photo) ? photo : (signedPhotos[photo]?.url ?? null);
  const activeSrc = activePhoto ? getPhotoSrc(activePhoto) : null;
  const activeFailed = activePhoto ? failedPhotos[activePhoto] === true : false;

  return (
    <div className="mt-3">
      <p className="mb-2 text-xs font-medium text-muted-foreground">
        {label} ({photos.length})
      </p>
      <div className="grid w-full max-w-md grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
        {photos.map((photo, index) => {
          const src = getPhotoSrc(photo);
          return (
            <div
              key={`${photo}-${index}`}
              className="relative aspect-square overflow-hidden rounded-xl border bg-muted"
            >
              {failedPhotos[photo] ? (
                <div className="flex size-full flex-col items-center justify-center gap-1 p-2 text-center text-[10px] text-muted-foreground">
                  <ImageOff className="h-5 w-5" aria-hidden="true" />
                  <span>Image unavailable</span>
                </div>
              ) : src ? (
                <button
                  type="button"
                  onClick={() => setActivePhoto(photo)}
                  className="group size-full cursor-zoom-in"
                  aria-label={`Enlarge customer photo ${index + 1}`}
                >
                  <img
                    src={src}
                    alt={`Customer photo ${index + 1}`}
                    loading="lazy"
                    decoding="async"
                    className="size-full object-cover transition-transform duration-200 group-hover:scale-105"
                    onLoad={() => handleImageLoad(photo)}
                    onError={() => handleImageError(photo)}
                  />
                </button>
              ) : (
                <div className="flex size-full items-center justify-center p-2 text-center text-[10px] text-muted-foreground">
                  Loading image...
                </div>
              )}
            </div>
          );
        })}
      </div>

      <Dialog open={activePhoto !== null} onOpenChange={(open) => !open && setActivePhoto(null)}>
        <DialogContent className="max-w-4xl p-2 sm:p-3">
          <DialogTitle className="sr-only">Customer photo</DialogTitle>
          {activePhoto && activeSrc && !activeFailed ? (
            <img
              src={activeSrc}
              alt="Customer photo enlarged"
              className="mx-auto max-h-[80vh] w-auto max-w-full rounded object-contain"
              onLoad={() => handleImageLoad(activePhoto)}
              onError={() => handleImageError(activePhoto)}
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
