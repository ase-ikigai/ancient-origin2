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

export const TAGLINE = "Wear a story, carry a legacy.";

// The medallion, the name, and the line the company goes by. It sizes itself to the screen; on a
// phone the name breaks onto two lines so it keeps clear of the icons. `compact` is the small one
// for the workspaces' side menus, without the line.
export function Logo({ to = "/store", compact = false }) {
  return (
    <Link to={to} className={`flex items-center text-ao-accent shrink-0 ${compact ? "gap-2.5" : "gap-2.5 sm:gap-3.5"}`} data-testid="nav-logo">
      <Medallion className={compact ? "h-11 w-11" : "h-11 w-11 max-[359px]:h-9 max-[359px]:w-9 sm:h-14 sm:w-14 xl:h-16 xl:w-16"} />
      <span className="leading-none">
        <span className={`block whitespace-nowrap font-serif font-bold text-ao-ink ${compact ? "text-[16px] min-[480px]:text-[17px] tracking-[0.02em]" : "text-[16px] sm:text-[22px] xl:text-[27px] tracking-[0.03em]"} max-[479px]:leading-[1.1]`}>
          THE ANCIENT <span className="max-[479px]:block">ORIGINS</span>
        </span>
        {!compact && <span className="block whitespace-nowrap mt-1 sm:mt-1.5 font-serif-it text-[12px] max-[359px]:text-[11px] sm:text-[15px] xl:text-[17px] text-ao-accent" data-testid="tagline">{TAGLINE}</span>}
      </span>
    </Link>
  );
}
