import { Link } from "react-router-dom";
import { useBrand } from "@/context/BrandContext";
import { img } from "@/lib/api";

export function ArchMark({ className = "h-12 w-10" }) {
  return (
    <svg viewBox="0 0 40 48" className={className} fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden>
      <path d="M2 47V20C2 10 10 2 20 2s18 8 18 18v27z" />
      <path d="M7 47V21c0-7.5 5.8-13.5 13-13.5S33 13.5 33 21v26" opacity="0.55" />
      <path d="M14.5 37 20 27l5.5 10z" />
    </svg>
  );
}

// The peacock medallion, in blue-pottery glaze, or the logo the owner has uploaded, shown whole
// whatever its shape. The wordmark beside it stays, because the medallion's own lettering is too
// small to read at header size.
export function Medallion({ src = "", className = "h-12 w-12" }) {
  if (src) return <img src={img(src)} alt="" className={`${className} rounded-md shrink-0 object-contain`} data-testid="custom-logo" />;
  return <img src="/brand/logo-96.png" srcSet="/brand/logo-96.png 1x, /brand/logo-256.png 2.5x" alt="" className={`${className} rounded-full shrink-0 shadow-[0_0_0_1px_rgba(44,196,165,0.35),0_6px_22px_-6px_rgba(30,144,255,0.55)]`} />;
}

// The logo, the name, and the line the company goes by. It sizes itself to the screen; on a phone
// the name's last word drops to a second line so it keeps clear of the icons, and a long name wraps
// at every size. `compact` is the small one for the workspaces, without the line, and `stack` always
// breaks the name in two, for the narrow side menu. `bar` is the one in the header, where a phone has no room
// for the line on one row, so it is left to the home page and the footer.
export function Logo({ to = "/store", compact = false, stack = false, bar = false }) {
  const { brand } = useBrand();
  const words = brand.name.toUpperCase().split(" ");
  const last = words.pop();
  const long = brand.name.length > 22;
  const size = compact ? "text-[17px] min-[480px]:text-[18px] tracking-[0.02em]" : long ? "text-[17px] sm:text-[18px] xl:text-[21px] tracking-[0.02em]" : "text-[19px] max-[359px]:text-[17px] sm:text-[22px] xl:text-[27px] tracking-[0.03em]";
  const wrap = long ? "max-w-[150px] min-[480px]:max-w-[240px] xl:max-w-[320px] [overflow-wrap:anywhere] leading-[1.1]" : "whitespace-nowrap max-[479px]:leading-[1.1]";
  return (
    <Link to={to} className={`flex items-center text-ao-accent min-w-0 lg:shrink-0 ${compact ? "" : "max-lg:flex-1"} ${compact ? "gap-2.5" : "gap-2.5 sm:gap-3.5"}`} data-testid="nav-logo">
      <Medallion src={brand.logo_url} className={compact ? "h-11 w-11" : "h-11 w-11 max-[359px]:h-9 max-[359px]:w-9 sm:h-14 sm:w-14 xl:h-16 xl:w-16"} />
      <span className="leading-none min-w-0">
        <span className={`block font-serif font-bold text-ao-ink ${size} ${wrap} ${stack ? "leading-[1.1]" : ""}`}>
          {words.join(" ")} <span className={long ? "" : stack ? "block" : "max-[479px]:block"}>{last}</span>
        </span>
        {!compact && brand.tagline && <span className={`${bar ? "max-sm:hidden" : ""} block sm:whitespace-nowrap sm:max-w-[320px] sm:truncate leading-snug mt-0.5 sm:mt-1 font-serif-it text-[14px] sm:text-[17px] xl:text-[18px] text-ao-accent`} data-testid="tagline">{brand.tagline}</span>}
      </span>
    </Link>
  );
}
