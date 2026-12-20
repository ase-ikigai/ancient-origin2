// The backdrop for the intro: a handloom seen head-on, drawn here rather than photographed.
// Above the fell line the warp hangs bare - threads strung, nothing woven yet. At the fell the
// weft is being beaten in, and that is the only thing that moves: the picks travel exactly one
// spacing per cycle, so the loop has no seam. Below it the cloth is finished, with zari stripes
// running down it. The lamp sits at the weaver's hands, so that is where the light pools.
const WARP = 56;
const PICK = 26;
const FELL = 470;

export function LoomBackdrop() {
  const x = (i) => (1600 / (WARP - 1)) * i;
  // A handloom's warp is grouped, not uniform: every sixth thread is a lease, drawn heavier
  const warp = Array.from({ length: WARP }, (_, i) => (
    <line key={i} x1={x(i)} y1="-40" x2={x(i)} y2={FELL + 6} strokeWidth={i % 6 === 0 ? 1.7 : 0.8} opacity={i % 6 === 0 ? 0.6 : 0.28} />
  ));
  // Picks already beaten in, repeating every PICK so the travelling group tiles seamlessly
  const picks = Array.from({ length: 38 }, (_, i) => (
    <line key={i} x1="-40" y1={i * PICK} x2="1640" y2={i * PICK} strokeWidth="3.2" opacity="0.3" />
  ));
  // Zari: a few warp threads carry metal, and they only show where the cloth is woven
  const zari = [6, 13, 27, 42, 49].map((i) => (
    <line key={i} x1={x(i)} y1={FELL} x2={x(i)} y2="940" strokeWidth="2.6" opacity="0.5" />
  ));

  return (
    <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" role="presentation" aria-hidden>
      <defs>
        {/* the lamp at the weaver's hands, just under the fell */}
        <radialGradient id="loom-pool" cx="0.5" cy="0.56" r="0.6">
          <stop offset="0" stopColor="#E8D5AE" stopOpacity="0.42" />
          <stop offset="0.45" stopColor="#C9915F" stopOpacity="0.14" />
          <stop offset="1" stopColor="#100F0D" stopOpacity="0" />
        </radialGradient>
        {/* silk is not matte: the cloth carries a broad sheen across its middle */}
        <linearGradient id="loom-silk" x1="0" y1="0" x2="1" y2="0.2">
          <stop offset="0" stopColor="#2A0D0A" stopOpacity="0" />
          <stop offset="0.42" stopColor="#C9915F" stopOpacity="0.16" />
          <stop offset="0.6" stopColor="#E8D5AE" stopOpacity="0.1" />
          <stop offset="1" stopColor="#2A0D0A" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="loom-fade" cx="0.5" cy="0.5" r="0.54">
          <stop offset="0" stopColor="#fff" stopOpacity="1" />
          <stop offset="0.62" stopColor="#fff" stopOpacity="0.5" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <mask id="loom-edges"><rect x="-40" y="-40" width="1680" height="980" fill="url(#loom-fade)" /></mask>
        {/* the woven field: everything below the fell */}
        <clipPath id="loom-cloth"><rect x="-40" y={FELL} width="1680" height={940 - FELL} /></clipPath>
      </defs>

      <rect x="0" y="0" width="1600" height="900" fill="url(#loom-pool)" />

      <g mask="url(#loom-edges)">
        <g stroke="#C4A574" fill="none">{warp}</g>

        <g clipPath="url(#loom-cloth)">
          <rect x="-40" y={FELL} width="1680" height={940 - FELL} fill="url(#loom-silk)" />
          <g className="loom-weft" stroke="#C9915F" fill="none">{picks}</g>
          <g stroke="#E8D5AE" fill="none">{zari}</g>
        </g>

        {/* the fell: the bright edge where the shuttle has just passed, and the reed above it */}
        <line x1="-40" y1={FELL} x2="1640" y2={FELL} stroke="#E8D5AE" strokeWidth="3" opacity="0.55" />
        <rect x="-40" y={FELL - 16} width="1680" height="9" fill="#0B0907" opacity="0.8" />
      </g>

      {/* the breast beam the cloth rolls over, and the shuttle laid on it */}
      <g mask="url(#loom-edges)" opacity="0.9">
        <rect x="-40" y="846" width="1680" height="30" rx="15" fill="#0B0907" />
        <path d="M690 846c24-15 196-15 220 0z" fill="#0B0907" />
      </g>
    </svg>
  );
}
