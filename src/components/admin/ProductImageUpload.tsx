import { useState, useCallback } from "react";
import { Loader2, Upload, X, Image as ImageIcon } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { prepareProductImage } from "@/lib/image";

interface ProductImageUploadProps {
  urls: string[];
  onChange: (urls: string[]) => void;
  disabled?: boolean;
}

export function ProductImageUpload({ urls, onChange, disabled }: ProductImageUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<number>(0);

  const onUpload = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (!files || files.length === 0) return;

      setUploading(true);
      setProgress(0);
      const newUrls = [...urls];

      try {
        for (let i = 0; i < files.length; i++) {
          const original = files[i];
          if (!original) continue;

          // Basic validation
          if (!original.type.startsWith("image/")) {
            toast.error(`${original.name} is not an image`);
            continue;
          }
          // Phone photos are shrunk first (about 1600 px, WebP) so pages load fast.
          const file = await prepareProductImage(original);
          if (file.size > 5 * 1024 * 1024) {
            toast.error(`${original.name} is too large (max 5MB)`);
            continue;
          }

          const fileExt = file.name.split(".").pop();
          const fileName = `${Math.random().toString(36).substring(2)}-${Date.now()}.${fileExt}`;
          const filePath = fileName;

          const { error: uploadError, data } = await supabase.storage
            .from("products")
            .upload(filePath, file);

          if (uploadError) throw uploadError;

          if (data) {
            const { data: { publicUrl } } = supabase.storage
              .from("products")
              .getPublicUrl(data.path);
            
            newUrls.push(publicUrl);
          }
          
          setProgress(Math.round(((i + 1) / files.length) * 100));
        }
        
        onChange(newUrls);
        toast.success("Images uploaded successfully");
      } catch (error: unknown) {
        toast.error(error instanceof Error ? error.message : "Error uploading images");
        console.error("Upload error:", error);
      } finally {
        setUploading(false);
        setProgress(0);
        // Clear input
        e.target.value = "";
      }
    },
    [urls, onChange]
  );

  const removeImage = (index: number) => {
    const newUrls = urls.filter((_, i) => i !== index);
    onChange(newUrls);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {urls.map((url, index) => (
          <div key={url} className="group relative aspect-square overflow-hidden rounded-xl border bg-muted">
            <img src={url} alt={`Product ${index + 1}`} className="size-full object-cover" />
            <button
              type="button"
              onClick={() => removeImage(index)}
              disabled={disabled}
              className="absolute right-1 top-1 rounded-full bg-background/80 p-1 text-destructive opacity-0 transition-opacity hover:bg-background group-hover:opacity-100 disabled:cursor-not-allowed"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
        
        <label
          className={cn(
            "flex aspect-square cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface transition-colors hover:bg-muted/50",
            (disabled || uploading) && "pointer-events-none opacity-50"
          )}
        >
          {uploading ? (
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          ) : (
            <>
              <Upload className="mb-2 h-6 w-6 text-muted-foreground" />
              <span className="text-xs text-muted-foreground text-center px-2">Click to upload or drag & drop</span>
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
      </div>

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
