import { useState } from "react";
import { Check, Palette } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { MODES, useMode } from "@/context/ModeContext";

// A little glazed tile in the look's three main colours
export function Swatch({ colors }) {
  const [a, b, c] = colors;
  return (
    <span
      aria-hidden
      className="h-9 w-9 shrink-0 rounded-full ring-1 ring-ao-ink/15"
      style={{ background: `linear-gradient(135deg, ${a} 0 48%, ${b} 48% 76%, ${c} 76%)` }}
    />
  );
}

// The shopper chooses how the whole shop looks; the choice is remembered on this device
export function ModePicker({ className = "" }) {
  const { mode, setMode } = useMode();
  const [open, setOpen] = useState(false);
  const pick = (k) => {
    setMode(k);
    setOpen(false);
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button className={className} aria-label="Change how the shop looks" data-testid="mode-picker">
          <Palette className="h-[19px] w-[19px]" strokeWidth={1.5} />
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={10} className="w-[320px] p-2 rounded-lg bg-ao-raised border-ao-line text-ao-ink shadow-xl" data-testid="mode-menu">
        <p className="px-2.5 pt-1.5 pb-2 text-[13px] text-ao-muted">Choose how the shop looks. We'll remember it on this device.</p>
        <div role="radiogroup" aria-label="Look">
          {MODES.map((m) => {
            const on = mode === m.k;
            return (
              <button
                key={m.k}
                role="radio"
                aria-checked={on}
                onClick={() => pick(m.k)}
                className={`w-full flex items-center gap-3 rounded-md px-2.5 py-2 text-left transition-colors ${on ? "bg-ao-hilite" : "hover:bg-ao-ink/5"}`}
                data-testid={`mode-${m.k}`}
              >
                <Swatch colors={m.swatch} />
                <span className="flex-1 min-w-0">
                  <span className="block text-[15px] font-medium">{m.l}</span>
                  <span className="block text-[13px] text-ao-muted leading-snug">{m.d}</span>
                </span>
                {on && <Check className="h-4 w-4 text-ao-accent shrink-0" strokeWidth={2.2} />}
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}
