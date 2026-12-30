import { Share2 } from "lucide-react";

/**
 * Opens the phone's share sheet when there is one; otherwise opens WhatsApp with the
 * link ready to send (WhatsApp is how most shoppers pass products around).
 */
export function ShareButton({ title, url, className }: { title: string; url: string; className?: string }) {
  const share = async () => {
    const text = `${title} at iAURA`;
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({ title, text, url });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    const message = `${text}\n${url}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, "_blank", "noopener");
  };

  return (
    <button
      type="button"
      onClick={() => void share()}
      aria-label={`Share ${title}`}
      className={className}
    >
      <Share2 className="size-5" aria-hidden="true" />
    </button>
  );
}
