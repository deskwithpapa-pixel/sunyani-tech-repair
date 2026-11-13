import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, Upload, X, Image as ImageIcon } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth";

const REQUEST_ATTACHMENT_BUCKET = "request-attachments";

const SESSION_ERROR_PATTERN =
  /upload session|row-level security|new row violates|permission denied|expired|jwt|unauthorized/i;

function isUploadSessionError(error: unknown): boolean {
  if (error === null || error === undefined) return false;

  if (typeof error === "object") {
    const candidate = error as { message?: unknown; status?: unknown; statusCode?: unknown };
    const status = Number(candidate.statusCode ?? candidate.status);
    if (status === 401 || status === 403) return true;
    if (typeof candidate.message === "string" && SESSION_ERROR_PATTERN.test(candidate.message)) {
      return true;
    }
  }

  return SESSION_ERROR_PATTERN.test(String(error));
}

interface RequestImageUploadProps {
  urls: string[];
  onChange: (urls: string[]) => void;
  onUploadStateChange?: (uploading: boolean) => void;
  disabled?: boolean;
  maxFiles?: number;
  bucket?: string;
  label?: string;
}

export function RequestImageUpload({
  urls,
  onChange,
  onUploadStateChange,
  disabled,
  maxFiles = 5,
  bucket = REQUEST_ATTACHMENT_BUCKET,
  label,
}: RequestImageUploadProps) {
  const { user } = useAuth();
  const [uploading, setUploading] = useState(false);
  const [removingPath, setRemovingPath] = useState<string | null>(null);
  const [progress, setProgress] = useState<number>(0);
  const [previews, setPreviews] = useState<Record<string, string>>({});
  const previewsRef = useRef<Record<string, string>>({});
  const uploadSessionRef = useRef<{ token: string; deletionSecret: string } | null>(null);
  const userRef = useRef(user);
  const urlsRef = useRef(urls);
  const onChangeRef = useRef(onChange);
  const previousUserIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    urlsRef.current = urls;
  }, [urls]);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    onUploadStateChange?.(uploading);
  }, [uploading, onUploadStateChange]);

  // Upload sessions are bound to the identity that created them. When the user
  // signs in or out, any objects uploaded under the previous identity can no
  // longer be attached to a request, so drop the token and deletion secret and
  // ask for a re-upload instead of failing later at submission time.
  useEffect(() => {
    const currentUserId = user?.id ?? null;

    if (previousUserIdRef.current === undefined) {
      previousUserIdRef.current = currentUserId;
      return;
    }

    if (previousUserIdRef.current === currentUserId) return;
    previousUserIdRef.current = currentUserId;
    uploadSessionRef.current = null;

    if (urlsRef.current.length > 0) {
      onChangeRef.current([]);
      toast.warning("Please re-upload your photos", {
        description:
          "Your photos were uploaded before you signed in or out, so they can no longer be attached to this request. Upload them again to include them.",
      });
    }
  }, [user]);

  useEffect(() => {
    return () => {
      for (const previewUrl of Object.values(previewsRef.current)) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, []);

  useEffect(() => {
    if (urls.length === 0) uploadSessionRef.current = null;

    const currentPaths = new Set(urls);
    const next = { ...previewsRef.current };
    let changed = false;

    for (const filePath of Object.keys(next)) {
      const previewUrl = next[filePath];
      if (!currentPaths.has(filePath) && previewUrl) {
        URL.revokeObjectURL(previewUrl);
        delete next[filePath];
        changed = true;
      }
    }

    if (changed) {
      previewsRef.current = next;
      setPreviews(next);
    }
  }, [urls]);

  const commitPreviews = useCallback((entries: Array<{ path: string; previewUrl: string }>) => {
    if (entries.length === 0) return;
    const next = { ...previewsRef.current };
    for (const entry of entries) next[entry.path] = entry.previewUrl;
    previewsRef.current = next;
    setPreviews(next);
  }, []);

  const ensureUploadSession = useCallback(async () => {
    if (uploadSessionRef.current) return uploadSessionRef.current;

    // Session creation runs server-side so the rate-limit key comes from the
    // trusted ingress header rather than the browser. supabase-js sends the
    // current access token (or the anon key) automatically. The deletion secret
    // is returned once and kept only in memory for the lifetime of this session.
    const { data, error } = await supabase.functions.invoke<{
      token?: string;
      deletion_secret?: string;
    }>("create-upload-session", { method: "POST", body: {} });

    if (error) {
      let message = "Could not start a secure upload session";
      const context = (error as { context?: Response }).context;
      if (context) {
        try {
          const body = (await context.json()) as { error?: unknown };
          if (typeof body?.error === "string" && body.error) message = body.error;
        } catch {
          // Keep the generic message when the body is not JSON.
        }
      }
      throw new Error(message);
    }

    if (!data?.token || !data.deletion_secret) {
      throw new Error("Could not start a secure upload session");
    }

    const session = { token: data.token, deletionSecret: data.deletion_secret };
    uploadSessionRef.current = session;
    return session;
  }, []);

  const onUpload = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (!files || files.length === 0) return;

      const newPaths = [...urls];
      const pendingPreviews: Array<{ path: string; previewUrl: string }> = [];
      const identityAtStart = user?.id ?? null;
      const remaining = maxFiles - urls.length;
      const filesToUpload = Array.from(files).slice(0, remaining);
      if (filesToUpload.length === 0) {
        toast.error(`Maximum ${maxFiles} images allowed`);
        e.target.value = "";
        return;
      }

      setUploading(true);
      setProgress(0);

      try {
        let uploadSession: { token: string; deletionSecret: string } | null = null;

        for (let i = 0; i < filesToUpload.length; i++) {
          const file = filesToUpload[i];
          if (!file) continue;

          // Basic validation
          if (!file.type.startsWith("image/")) {
            toast.error(`${file.name} is not an image`);
            continue;
          }
          if (file.size > 5 * 1024 * 1024) {
            toast.error(`${file.name} is too large (max 5MB)`);
            continue;
          }

          if (bucket !== REQUEST_ATTACHMENT_BUCKET) {
            throw new Error("Request photos must use the request attachments bucket");
          }

          uploadSession ??= await ensureUploadSession();

          const fileExt =
            file.name
              .split(".")
              .pop()
              ?.toLowerCase()
              .replace(/[^a-z0-9]/g, "") || "jpg";
          const fileName = `${uploadSession.token}/${crypto.randomUUID()}.${fileExt}`;

          const { error: uploadError, data } = await supabase.storage
            .from(REQUEST_ATTACHMENT_BUCKET)
            .upload(fileName, file);

          if (uploadError) throw uploadError;

          if (data) {
            pendingPreviews.push({
              path: data.path,
              previewUrl: URL.createObjectURL(file),
            });
            newPaths.push(data.path);
          }

          setProgress(Math.round(((i + 1) / filesToUpload.length) * 100));
        }

        if (pendingPreviews.length === 0) return;

        if ((userRef.current?.id ?? null) !== identityAtStart) {
          // The identity changed while the last upload was in flight. Those
          // objects belong to the previous session and cannot be attached.
          uploadSessionRef.current = null;
          for (const { previewUrl } of pendingPreviews) URL.revokeObjectURL(previewUrl);
          pendingPreviews.length = 0;
          newPaths.length = 0;
          toast.warning("Please re-upload your photos", {
            description:
              "You signed in or out while your photos were uploading, so they could not be attached to this request.",
          });
          return;
        }

        commitPreviews(pendingPreviews);
        onChange(newPaths);
        toast.success("Images uploaded successfully");
      } catch (error: unknown) {
        const identityChanged = (userRef.current?.id ?? null) !== identityAtStart;
        const sessionError = isUploadSessionError(error);
        const rateLimited =
          error instanceof Error && /too many upload sessions/i.test(error.message);

        if (identityChanged || sessionError || rateLimited) {
          // None of these objects can be attached: the session belongs to a
          // different identity, is no longer valid, or no session was created.
          // Keep them out of form state. Any abandoned session stays
          // unconsumed, so scheduled cleanup removes its objects after expiry.
          uploadSessionRef.current = null;
          for (const { previewUrl } of pendingPreviews) URL.revokeObjectURL(previewUrl);
          pendingPreviews.length = 0;
          newPaths.length = 0;

          if (identityChanged) {
            toast.warning("Please re-upload your photos", {
              description:
                "You signed in or out while your photos were uploading, so they could not be attached to this request.",
            });
          } else if (rateLimited) {
            toast.error("Too many upload attempts", {
              description: "Please wait a minute and try again.",
            });
          } else {
            toast.error("Your secure upload session expired", {
              description: "Please upload the photos again to include them with this request.",
            });
          }

          console.error("Upload error:", error);
          return;
        }

        if (pendingPreviews.length > 0) {
          commitPreviews(pendingPreviews);
          onChange(newPaths);
          toast.error("Some images could not be uploaded", {
            description:
              "The photos that finished uploading were kept. Please retry the remaining photos.",
          });
        } else {
          toast.error(error instanceof Error ? error.message : "Error uploading images");
        }
        console.error("Upload error:", error);
      } finally {
        setUploading(false);
        setProgress(0);
        // Clear input
        e.target.value = "";
      }
    },
    [urls, onChange, bucket, maxFiles, commitPreviews, ensureUploadSession, user],
  );

  const removeImage = async (index: number) => {
    const filePath = urls[index];
    if (!filePath || removingPath) return;

    const identityAtStart = user?.id ?? null;
    setRemovingPath(filePath);

    try {
      const session = uploadSessionRef.current;
      const body: { path: string; deletion_secret?: string } = { path: filePath };

      // Only send the secret to the session that created this path. Guest
      // sessions cannot be deleted from the path/token alone; authenticated
      // sessions are verified from the caller's JWT server-side.
      if (session && session.token === filePath.split("/", 1)[0]) {
        body.deletion_secret = session.deletionSecret;
      }

      const { error } = await supabase.functions.invoke("delete-request-photo", {
        method: "POST",
        body,
      });

      if (error) throw error;

      if ((userRef.current?.id ?? null) !== identityAtStart) return;

      // Only drop the reference after the deletion function confirms the
      // Storage API removal. A failed delete (expired session, submitted
      // request, network) keeps the photo attached so the customer can retry.
      onChange(urls.filter((_, i) => i !== index));

      const previewUrl = previewsRef.current[filePath];
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
        const next = { ...previewsRef.current };
        delete next[filePath];
        previewsRef.current = next;
        setPreviews(next);
      }
    } catch (error) {
      console.error("Delete error:", error);
      toast.error("Could not remove that photo", {
        description: "The photo is still attached to this request. Please try again in a moment.",
      });
    } finally {
      setRemovingPath(null);
    }
  };

  return (
    <div className="space-y-3">
      {label && <p className="text-sm font-medium">{label}</p>}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
        {urls.map((filePath, index) => {
          const previewUrl =
            previews[filePath] ??
            (/^(?:https?:\/\/|blob:|data:)/i.test(filePath) ? filePath : null);

          return (
            <div
              key={`${filePath}-${index}`}
              className="group relative aspect-square overflow-hidden rounded-xl border bg-muted"
            >
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt={`Request photo ${index + 1}`}
                  className="size-full object-cover"
                />
              ) : (
                <div className="flex size-full items-center justify-center p-2 text-center text-[10px] text-muted-foreground">
                  <ImageIcon className="h-5 w-5" aria-hidden="true" />
                </div>
              )}
              <button
                type="button"
                onClick={() => removeImage(index)}
                disabled={disabled || removingPath !== null}
                aria-busy={removingPath === filePath}
                aria-label={`Remove photo ${index + 1}`}
                className="absolute right-1 top-1 rounded-full bg-background/80 p-1 text-destructive opacity-0 transition-opacity hover:bg-background group-hover:opacity-100 disabled:cursor-not-allowed"
              >
                {removingPath === filePath ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <X className="h-4 w-4" />
                )}
              </button>
            </div>
          );
        })}

        {urls.length < maxFiles && (
          <label
            className={cn(
              "flex aspect-square cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface transition-colors hover:bg-muted/50",
              (disabled || uploading) && "pointer-events-none opacity-50",
            )}
          >
            {uploading ? (
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            ) : (
              <>
                <Upload className="mb-2 h-6 w-6 text-muted-foreground" />
                <span className="text-xs text-muted-foreground text-center px-2">
                  Click to upload or drag & drop
                </span>
              </>
            )}
            <input
              type="file"
              multiple
              accept="image/*"
              onChange={onUpload}
              className="hidden"
              disabled={disabled || uploading}
            />
          </label>
        )}
      </div>
      <p className="text-xs text-muted-foreground">
        {urls.length}/{maxFiles} photos
      </p>

      {uploading && (
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>Uploading images...</span>
            <span>{progress}%</span>
          </div>
          <Progress value={progress} className="h-1" />
        </div>
      )}
    </div>
  );
}
