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

export function Logo({ to = "/store", compact = false }) {
  return (
    <Link to={to} className="flex items-center gap-3 text-[#C4A574] shrink-0" data-testid="nav-logo">
      <ArchMark className={compact ? "h-9 w-8" : "h-11 w-9"} />
      <span className="leading-none">
        <span className={`block font-display text-[#F2EDE4] tracking-[0.04em] ${compact ? "text-xl" : "text-2xl sm:text-[28px]"}`}>ANCIENT ORIGIN</span>
        {!compact && <span className="block mt-1.5 text-[10px] tracking-[0.14em] text-[#C4A574]">WOVEN IN HERITAGE</span>}
      </span>
    </Link>
  );
}
