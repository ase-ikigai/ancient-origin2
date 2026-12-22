// The cusped arch of a Mughal window (100 wide, 120 tall): three lobes up each side to a point
const ARCH = "M3 119V50A10 10 0 0 1 8 33A10 10 0 0 1 19 20A10 10 0 0 1 33 11Q45 9 50 2Q55 9 67 11A10 10 0 0 1 81 20A10 10 0 0 1 92 33A10 10 0 0 1 97 50V119Z";

// The shape every ArchFrame cuts its picture to. One per page is enough.
export function ArchShape() {
  return (
    <svg aria-hidden focusable="false" className="absolute h-0 w-0">
      <defs>
        <clipPath id="ao-arch" clipPathUnits="objectBoundingBox">
          <path d={ARCH} transform="scale(0.01 0.0083333)" />
        </clipPath>
      </defs>
    </svg>
  );
}

// A picture seen through the arch, with a gilt edge that turns to the look's accent when chosen
export function ArchFrame({ on = false, children }) {
  return (
    <span className="relative block aspect-[5/6]">
      <span className="absolute inset-[5px] block overflow-hidden bg-ao-well" style={{ clipPath: "url(#ao-arch)" }}>{children}</span>
      <svg aria-hidden viewBox="0 0 100 120" preserveAspectRatio="none" className={`absolute inset-0 h-full w-full overflow-visible transition-colors duration-300 ${on ? "text-ao-accent" : "text-ao-gilt group-hover:text-ao-accent"}`}>
        <path d={ARCH} fill="none" stroke="currentColor" strokeWidth={on ? 2.5 : 1.5} vectorEffect="non-scaling-stroke" />
      </svg>
    </span>
  );
}
