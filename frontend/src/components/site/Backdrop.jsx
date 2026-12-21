import { FAR, FAR_SIZE, NEAR, NEAR_SIZE, asBackground, tile } from "@/components/site/blossoms";

// Drawn once: the two flower tiles as CSS backgrounds, so the browser repeats them for free
const NEAR_BG = asBackground(tile(NEAR, NEAR_SIZE));
const FAR_BG = asBackground(tile(FAR, FAR_SIZE));

// The page behind every page: royal blue melting into bottle green, with two slow glows drifting
// across it (see .ao-backdrop in index.css) and three-petalled blue flowers scattered over it
// (see blossoms.js). Pages are see-through, so this shows wherever a page has no surface of its
// own. Fixed, behind everything and never in the way of a click.
export function Backdrop() {
  return (
    <div className="ao-backdrop no-print" aria-hidden data-testid="backdrop">
      <div className="ao-blossoms ao-blossoms-far" style={{ "--tile": FAR_BG }} data-testid="blossoms-far" />
      <div className="ao-blossoms" style={{ "--tile": NEAR_BG }} data-testid="blossoms" />
    </div>
  );
}
