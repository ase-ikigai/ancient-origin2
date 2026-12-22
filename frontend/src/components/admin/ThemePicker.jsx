import { MODES } from "@/context/ModeContext";

// A little glazed tile in the theme's three main colours
export function Swatch({ colors }) {
  const [a, b, c] = colors;
  return <span aria-hidden className="h-9 w-9 shrink-0 rounded-full ring-1 ring-ao-ink/20" style={{ background: `linear-gradient(135deg, ${a} 0 48%, ${b} 48% 76%, ${c} 76%)` }} />;
}

// Every theme with its colours and what it looks like; the owner picks one for the whole shop
export function ThemePicker({ value, onChange }) {
  return (
    <div role="radiogroup" aria-label="Shop theme" className="grid sm:grid-cols-2 gap-2" data-testid="theme-picker">
      {MODES.map((m) => {
        const on = value === m.k;
        return (
          <button key={m.k} type="button" role="radio" aria-checked={on} onClick={() => onChange(m.k)} className={`flex items-center gap-3 rounded-md border p-3 text-left ${on ? "border-ao-accent bg-ao-hilite" : "border-ao-line hover:border-ao-accent/60"}`} data-testid={`theme-${m.k}`}>
            <Swatch colors={m.swatch} />
            <span className="min-w-0">
              <span className="block text-[14px] font-bold text-ao-ink">{m.l}</span>
              <span className="block text-[12px] text-ao-muted">{m.d}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
