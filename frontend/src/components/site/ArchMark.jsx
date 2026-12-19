// The temple-arch mark, used on the story page and on the printed QR stickers.
// Takes its colour from the text colour around it, so it prints in ink as readily as it glows.
export function ArchMark({ className = "h-12 w-10" }) {
  return (
    <svg viewBox="0 0 40 48" className={className} fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden>
      <path d="M2 47V20C2 10 10 2 20 2s18 8 18 18v27z" />
      <path d="M7 47V21c0-7.5 5.8-13.5 13-13.5S33 13.5 33 21v26" opacity="0.55" />
      <path d="M14.5 37 20 27l5.5 10z" />
    </svg>
  );
}
