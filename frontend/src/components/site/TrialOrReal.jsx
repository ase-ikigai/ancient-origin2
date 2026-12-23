import { useReal } from "@/context/RealContext";

// Whether an item is a real product or still a trial one. One press changes it; only admins see it.
export function TrialOrReal({ real, onChange, of, ...rest }) {
  const word = (on) => `relative z-10 grid place-items-center transition-colors duration-300 ${on ? "font-semibold text-ao-btn-ink" : "text-ao-muted"}`;
  return (
    <button type="button" role="switch" aria-checked={real} aria-label={`${of} is a real product`} onClick={() => onChange(!real)} className="relative inline-grid h-9 w-[124px] shrink-0 grid-cols-2 rounded-full border border-ao-line bg-ao-sunk p-0.5 text-[15px]" {...rest}>
      <span aria-hidden className={`absolute inset-y-0.5 left-0.5 w-[calc(50%-2px)] rounded-full bg-ao-btn transition-transform duration-300 ao-glides motion-reduce:transition-none ${real ? "translate-x-full" : ""}`} />
      <span className={word(!real)}>Trial</span>
      <span className={word(real)}>Real</span>
    </button>
  );
}

// The same button beside an item in the shop. Nothing at all for a shopper.
export function ShopMark({ p, className = "" }) {
  const { real, mark } = useReal();
  if (!real) return null;
  return <div className={className}><TrialOrReal real={real.includes(p.id)} of={p.name} onChange={(on) => mark(p.id, on)} data-testid={`mark-${p.id}`} /></div>;
}
