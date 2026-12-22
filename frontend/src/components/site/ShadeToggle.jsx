import { Moon, Sun } from "lucide-react";
import { useMode } from "@/context/ModeContext";

const useShade = () => {
  const { shade, setShade } = useMode();
  const other = shade === "dark" ? "light" : "dark";
  return { shade, other, flip: () => setShade(other) };
};

// Light or dark, in whichever theme the shop is wearing. A sun or a moon in the header bars…
export function ShadeToggle({ className = "" }) {
  const { other, flip } = useShade();
  const Icon = other === "light" ? Sun : Moon;
  return (
    <button type="button" onClick={flip} className={`grid place-items-center rounded-full text-ao-ink hover:bg-ao-ink/5 ${className}`} aria-label={`Switch to ${other} mode`} title={`Switch to ${other} mode`} data-testid="shade-toggle">
      <Icon className="h-[21px] w-[21px]" strokeWidth={1.6} />
    </button>
  );
}

// …and a labelled switch in the side menu, which is where phones have it
export function ShadeSwitch({ className = "" }) {
  const { shade, flip } = useShade();
  const on = shade === "dark";
  return (
    <button type="button" role="switch" aria-checked={on} onClick={flip} className={`flex items-center justify-between text-[17px] text-ao-ink ${className}`} data-testid="shade-switch">
      Dark mode
      <span aria-hidden className={`h-7 w-12 rounded-full p-0.5 ${on ? "bg-ao-btn" : "bg-ao-line-strong"}`}>
        <span className={`grid place-items-center h-6 w-6 rounded-full bg-ao-page text-ao-ink transition-transform ${on ? "translate-x-5" : ""}`}>{on ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}</span>
      </span>
    </button>
  );
}
