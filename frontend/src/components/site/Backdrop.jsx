// The page behind every page: the royal night with two soft glows (see .ao-backdrop) and a few
// peacock feathers drifting down through it. Pages are see-through, so this shows wherever a page
// has no surface of its own. Fixed, behind everything and never in the way of a click; the
// feathers stop for anyone who prefers reduced motion.

// x: where it falls, as a share of the width. size in px; nearer (bigger) feathers are brighter
// and fall faster. delay is negative so the sky is already full when the page opens.
export const FEATHERS = [
  { x: 6, size: 46, dur: 26, delay: -4, sway: 26, drift: 40, near: true },
  { x: 17, size: 28, dur: 34, delay: -21, sway: 16, drift: -20 },
  { x: 29, size: 36, dur: 30, delay: -12, sway: 22, drift: 30 },
  { x: 41, size: 24, dur: 38, delay: -30, sway: 14, drift: -10 },
  { x: 53, size: 52, dur: 24, delay: -17, sway: 30, drift: -40, near: true },
  { x: 64, size: 30, dur: 33, delay: -7, sway: 18, drift: 24 },
  { x: 75, size: 40, dur: 28, delay: -25, sway: 24, drift: -28 },
  { x: 86, size: 26, dur: 36, delay: -2, sway: 15, drift: 16 },
  { x: 94, size: 44, dur: 27, delay: -14, sway: 26, drift: -34, near: true },
  { x: 35, size: 22, dur: 40, delay: -36, sway: 12, drift: 12 },
];

// One feather, drawn once: a fine shaft, barbs that thin out towards the quill, and the eye
// (bronze, peacock green, royal blue, a deep heart with a dodger-blue glint).
export function FeatherSymbol() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden focusable="false">
      <defs>
        <linearGradient id="ao-feather-barbs" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2CC4A5" stopOpacity="0.85" />
          <stop offset="0.5" stopColor="#1F8F6E" stopOpacity="0.5" />
          <stop offset="1" stopColor="#1F8F6E" stopOpacity="0" />
        </linearGradient>
        <symbol id="ao-feather" viewBox="0 0 40 120">
          <path d="M20 4C34 14 37 34 31 56 27 72 23 86 20 100 17 86 13 72 9 56 3 34 6 14 20 4Z" fill="url(#ao-feather-barbs)" />
          <path d="M20 40 33 30M20 52 31 44M20 64 28 58M20 76 25 72M20 40 7 30M20 52 9 44M20 64 12 58M20 76 15 72" stroke="#7FE3CF" strokeOpacity="0.35" strokeWidth="0.6" fill="none" />
          <ellipse cx="20" cy="24" rx="11" ry="13" fill="#B7A33E" opacity="0.8" />
          <ellipse cx="20" cy="24.6" rx="8.4" ry="10" fill="#2CC4A5" />
          <ellipse cx="20" cy="25.6" rx="6" ry="7.1" fill="#2B4FD8" />
          <ellipse cx="20" cy="26.6" rx="3.6" ry="4.6" fill="#0B1A6B" />
          <ellipse cx="18.6" cy="24.6" rx="1.1" ry="1.5" fill="#1E90FF" />
          <path d="M20 6V118" stroke="#D3DCF2" strokeOpacity="0.55" strokeWidth="0.8" />
        </symbol>
      </defs>
    </svg>
  );
}

export function Backdrop() {
  return (
    <div className="ao-backdrop no-print" aria-hidden data-testid="backdrop">
      <FeatherSymbol />
      {FEATHERS.map((f, i) => (
        <span
          key={i}
          className={`ao-feather ${i >= 6 ? "hidden sm:block" : ""}`}
          style={{
            "--x": `${f.x}%`,
            "--size": `${f.size}px`,
            "--dur": `${f.dur}s`,
            "--delay": `${f.delay}s`,
            "--sway": `${f.sway}px`,
            "--drift": `${f.drift}px`,
            opacity: f.near ? 0.6 : 0.34,
            filter: f.near ? undefined : "blur(0.6px)",
          }}
          data-testid="feather"
        >
          <svg viewBox="0 0 40 120"><use href="#ao-feather" /></svg>
        </span>
      ))}
    </div>
  );
}
