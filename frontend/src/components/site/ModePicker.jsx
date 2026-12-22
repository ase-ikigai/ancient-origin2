import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { Palette, X } from "lucide-react";
import { MODES, useMode } from "@/context/ModeContext";

// A little glazed tile in the look's three main colours
export function Swatch({ colors, small = false }) {
  const [a, b, c] = colors;
  return (
    <span
      aria-hidden
      className={`${small ? "h-7 w-7" : "h-9 w-9"} shrink-0 rounded-full ring-1 ring-ao-ink/20`}
      style={{ background: `linear-gradient(135deg, ${a} 0 48%, ${b} 48% 76%, ${c} 76%)` }}
    />
  );
}

// The shop's own pages show the bar; the workspaces, sign-in and sticker sheets don't
const QUIET = /^\/(admin|manufacturer|login|qr)\b/;

// The bar of themes along the bottom of the shop: a button for every theme, always in view so a
// shopper can try one after another. A theme only changes how the shop looks, like a season; the
// collection is the same in all of them. Choosing one leaves the bar open; hiding it leaves a
// small "Themes" button to bring it back.
export function LookDock() {
  const { mode, setMode, dockOpen, setDockOpen } = useMode();
  const { pathname } = useLocation();
  const quiet = QUIET.test(pathname);
  const current = MODES.find((m) => m.k === mode);

  // Room at the foot of every page, so the bar never sits on top of the last line
  useEffect(() => {
    document.documentElement.dataset.dock = !quiet && dockOpen ? "open" : "closed";
  }, [quiet, dockOpen]);

  if (quiet) return null;
  if (!dockOpen) {
    return (
      <button
        onClick={() => setDockOpen(true)}
        className="no-print fixed bottom-4 left-4 z-40 inline-flex items-center gap-2 h-11 pl-3 pr-4 rounded-full bg-ao-btn text-ao-btn-ink text-[17px] font-bold shadow-lg hover:bg-ao-btn-hover"
        data-testid="looks-show"
      >
        <Palette className="h-[18px] w-[18px]" strokeWidth={1.8} /> Themes
      </button>
    );
  }
  return (
    <nav aria-label="Themes" className="no-print fixed bottom-3 inset-x-3 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 sm:w-max sm:max-w-[calc(100vw-1.5rem)] z-40" data-testid="look-dock">
      <div className="flex items-center gap-1 sm:gap-2 p-1.5 sm:p-2 rounded-2xl sm:rounded-full bg-ao-raised/95 border border-ao-line-strong shadow-[0_12px_36px_-10px_rgba(0,0,0,0.45)] backdrop-blur-md">
        <span className="hidden lg:block pl-3 pr-1 text-[16px] font-bold text-ao-ink whitespace-nowrap">Try a theme</span>
        <div role="radiogroup" aria-label="Theme" className="flex flex-1 min-w-0 gap-1 overflow-x-auto scrollbar-thin">
          {MODES.map((m) => {
            const on = mode === m.k;
            return (
              <button
                key={m.k}
                role="radio"
                aria-checked={on}
                title={m.d}
                onClick={() => setMode(m.k)}
                className={`shrink-0 flex flex-col sm:flex-row items-center gap-1 sm:gap-2 rounded-xl sm:rounded-full px-2 sm:pl-1.5 sm:pr-4 py-1.5 text-[13px] sm:text-[16px] font-bold transition-colors ${on ? "bg-ao-btn text-ao-btn-ink" : "text-ao-ink hover:bg-ao-ink/10"}`}
                data-testid={`look-${m.k}`}
              >
                <Swatch colors={m.swatch} small />
                {m.l}
              </button>
            );
          })}
        </div>
        <button onClick={() => setDockOpen(false)} aria-label="Hide the themes" className="shrink-0 h-9 w-9 grid place-items-center rounded-full text-ao-muted hover:bg-ao-ink/10 hover:text-ao-ink" data-testid="looks-hide">
          <X className="h-4 w-4" />
        </button>
      </div>
      <p className="sr-only" aria-live="polite" data-testid="look-now">{`Showing the ${current.l} theme: ${current.d}. The collection is the same in every theme.`}</p>
    </nav>
  );
}

// The palette button in the header shows or hides the bar of themes
export function ModePicker({ className = "" }) {
  const { dockOpen, setDockOpen } = useMode();
  return (
    <button onClick={() => setDockOpen(!dockOpen)} className={className} aria-label={dockOpen ? "Hide the themes" : "Show the themes"} aria-pressed={dockOpen} data-testid="mode-picker">
      <Palette className="h-[22px] w-[22px]" strokeWidth={1.6} />
    </button>
  );
}
