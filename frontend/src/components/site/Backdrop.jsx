// The page behind every page: royal blue melting into bottle green, with two slow glows drifting
// across it (see .ao-backdrop in index.css). Pages are see-through, so this shows wherever a page
// has no surface of its own. Fixed, behind everything and never in the way of a click.
export function Backdrop() {
  return <div className="ao-backdrop no-print" aria-hidden data-testid="backdrop" />;
}
