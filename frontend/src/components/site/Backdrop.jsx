import { useMode } from "@/context/ModeContext";
import { ART } from "@/components/site/LookArt";

// The page behind every page, in the shop's theme and the shopper's light or dark: its colour and two soft glows (see
// .ao-backdrop in index.css) and its own decoration (LookArt.jsx): porcelain crackle and cobalt
// flowers, Christmas snow and trees, Holiday lights and diyas, Fun Holi colours, Traditional
// kolam. Pages are see-through, so this shows wherever a page has no surface of its own. Fixed,
// behind everything and never in the way of a click.
export function Backdrop() {
  const { mode, shade } = useMode();
  const Art = ART[mode];
  return (
    <div className="ao-backdrop no-print" aria-hidden data-testid="backdrop" data-look={mode}>
      <Art shade={shade} />
      <div className="ao-veil" />
    </div>
  );
}
