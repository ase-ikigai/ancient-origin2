import { Link } from "react-router-dom";

export function ArchMark({ className = "h-12 w-10" }) {
  return (
    <svg viewBox="0 0 40 48" className={className} fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden>
      <path d="M2 47V20C2 10 10 2 20 2s18 8 18 18v27z" />
      <path d="M7 47V21c0-7.5 5.8-13.5 13-13.5S33 13.5 33 21v26" opacity="0.55" />
      <path d="M14.5 37 20 27l5.5 10z" />
    </svg>
  );
}

// The peacock medallion, in blue-pottery glaze. The wordmark beside it stays, because the
// medallion's own lettering is too small to read at header size.
export function Medallion({ className = "h-12 w-12" }) {
  return <img src="/brand/logo-96.png" srcSet="/brand/logo-96.png 1x, /brand/logo-256.png 2.5x" alt="" className={`${className} rounded-full shrink-0 shadow-[0_0_0_1px_rgba(44,196,165,0.35),0_6px_22px_-6px_rgba(30,144,255,0.55)]`} />;
}

export function Logo({ to = "/store", compact = false }) {
  return (
    <Link to={to} className="flex items-center gap-3 text-[#2CC4A5] shrink-0" data-testid="nav-logo">
      <Medallion className={compact ? "h-10 w-10" : "h-[52px] w-[52px]"} />
      <span className="leading-none">
        <span className={`block whitespace-nowrap font-display text-[#EEF3FC] tracking-[0.03em] ${compact ? "text-[15px] min-[400px]:text-[17px]" : "text-2xl sm:text-[26px]"}`}>THE ANCIENT ORIGINS</span>
        {!compact && <span className="block mt-1.5 text-[10px] tracking-[0.14em] text-[#2CC4A5]">WOVEN IN HERITAGE</span>}
      </span>
    </Link>
  );
}
