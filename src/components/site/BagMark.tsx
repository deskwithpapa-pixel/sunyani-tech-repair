export function BagMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" focusable="false" className={className}>
      <path
        d="M22 26V19a10 10 0 0 1 20 0v7"
        fill="none"
        stroke="#773788"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M15 24h34l7 33a2 2 0 0 1-2 2.5H10a2 2 0 0 1-2-2.5z"
        fill="#1fed3b"
      />
      <circle cx="23" cy="31" r="3" fill="#ffffff" />
      <circle cx="41" cy="31" r="3" fill="#ffffff" />
    </svg>
  );
}
