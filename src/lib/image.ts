/**
 * Shrinks a photo in the browser before it is uploaded: longest side at most
 * MAX_SIDE pixels, re-encoded as WebP (JPEG if the browser cannot make WebP).
 * Phone photos of 4 to 12 MB become roughly 100 to 300 KB, so product pages load
 * quickly on mobile data. If anything goes wrong the original file is returned.
 */
const MAX_SIDE = 1600;
const QUALITY = 0.82;

const KEEP_AS_IS = new Set(["image/svg+xml", "image/gif"]);

export async function prepareProductImage(file: File): Promise<File> {
  if (KEEP_AS_IS.has(file.type) || typeof createImageBitmap !== "function") return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      bitmap.close();
      return file;
    }
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", QUALITY),
    );
    if (!blob || blob.size === 0) return file;
    // A small original that would not get smaller is kept as it is.
    if (scale === 1 && blob.size >= file.size) return file;

    const ext = blob.type === "image/webp" ? "webp" : "jpg";
    const base = file.name.replace(/\.[^.]+$/, "") || "photo";
    return new File([blob], `${base}.${ext}`, { type: blob.type });
  } catch {
    return file;
  }
}
