import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, Upload, X, Image as ImageIcon } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

interface RequestImageUploadProps {
  urls: string[];
  onChange: (urls: string[]) => void;
  disabled?: boolean;
  maxFiles?: number;
  bucket?: string;
  label?: string;
}

export function RequestImageUpload({
  urls,
  onChange,
  disabled,
  maxFiles = 5,
  bucket = "request-attachments",
  label,
}: RequestImageUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<number>(0);
  const [previews, setPreviews] = useState<Record<string, string>>({});
  const previewsRef = useRef<Record<string, string>>({});

  useEffect(() => {
    return () => {
      for (const previewUrl of Object.values(previewsRef.current)) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, []);

  useEffect(() => {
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

  const onUpload = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (!files || files.length === 0) return;

      const newPaths = [...urls];
      const pendingPreviews: Array<{ path: string; previewUrl: string }> = [];
      let previewsCommitted = false;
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

          const fileExt = file.name.split(".").pop();
          const fileName = `${Math.random().toString(36).substring(2)}-${Date.now()}.${fileExt}`;
          const filePath = fileName;

          const { error: uploadError, data } = await supabase.storage
            .from(bucket)
            .upload(filePath, file);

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

        commitPreviews(pendingPreviews);
        previewsCommitted = true;
        onChange(newPaths);
        toast.success("Images uploaded successfully");
      } catch (error: unknown) {
        if (pendingPreviews.length > 0) {
          commitPreviews(pendingPreviews);
          previewsCommitted = true;
          onChange(newPaths);
          toast.error("Some images could not be uploaded", {
            description:
              "The photos that finished uploading were kept. Please retry the remaining photos.",
          });
        } else {
          toast.error(error instanceof Error ? error.message : "Error uploading images");
        }
        if (!previewsCommitted) {
          for (const { previewUrl } of pendingPreviews) URL.revokeObjectURL(previewUrl);
        }
        console.error("Upload error:", error);
      } finally {
        setUploading(false);
        setProgress(0);
        // Clear input
        e.target.value = "";
      }
    },
    [urls, onChange, bucket, maxFiles, commitPreviews],
  );

  const removeImage = (index: number) => {
    const filePath = urls[index];
    if (!filePath) return;

    const previewUrl = previewsRef.current[filePath];
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      const next = { ...previewsRef.current };
      delete next[filePath];
      previewsRef.current = next;
      setPreviews(next);
    }

    onChange(urls.filter((_, i) => i !== index));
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
                disabled={disabled}
                className="absolute right-1 top-1 rounded-full bg-background/80 p-1 text-destructive opacity-0 transition-opacity hover:bg-background group-hover:opacity-100 disabled:cursor-not-allowed"
              >
                <X className="h-4 w-4" />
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
