// The middle chapter of the landing story, drawn here rather than photographed: a lamp-lit
// temple wall. Ornament is what temple stone actually offers at this distance - lotus
// medallions, pilasters, a pierced jali screen - with the figures left in the dark of their
// niches, where the eye supplies them. The dancer and the Nataraja either side of this chapter
// are the sign-in scenes in AuthArt, so the whole story is the app's own artwork.

const STONE = { deep: "#231811", body: "#4A3527", lit: "#6E5038", edge: "#8C6A46", high: "#B08757" };

// A lotus medallion: eight petals inside a ring, the commonest thing cut into a temple wall
function Lotus({ x, y, r, petals = 8 }) {
  const leaves = Array.from({ length: petals }, (_, i) => (
    <ellipse key={i} cx={x} cy={y - r * 0.56} rx={r * 0.17} ry={r * 0.44} transform={`rotate(${(360 / petals) * i} ${x} ${y})`} />
  ));
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={STONE.deep} />
      <circle cx={x} cy={y} r={r} fill="none" stroke={STONE.edge} strokeWidth={r * 0.09} />
      <g fill={STONE.lit} stroke={STONE.edge} strokeWidth={r * 0.04}>{leaves}</g>
      <circle cx={x} cy={y} r={r * 0.17} fill={STONE.high} />
    </g>
  );
}

// A niche cut deep into the wall. The figure is there, but only its lit edge comes forward.
function Niche({ x, y, w, h }) {
  const r = w / 2;
  const arch = `M${x} ${y + h} V${y + r} a${r} ${r} 0 0 1 ${w} 0 V${y + h} Z`;
  return (
    <g>
      <path d={arch} fill={STONE.deep} />
      {/* the shoulder and raised arm of whoever stands in there, catching the lamp */}
      <path
        d={`M${x + w * 0.34} ${y + h} q${w * 0.04} -${h * 0.3} ${w * 0.13} -${h * 0.36} q${w * 0.1} -${h * 0.05} ${w * 0.12} ${h * 0.08} l0 ${h * 0.28} Z`}
        fill={STONE.body}
        opacity="0.4"
      />
      <path d={arch} fill="none" stroke={STONE.edge} strokeWidth="3.5" />
      {/* pilasters flanking it, each with a cushion capital */}
      {[x - 17, x + w + 5].map((px) => (
        <g key={px}>
          <rect x={px} y={y + r * 0.42} width="12" height={h - r * 0.42} fill={STONE.lit} />
          <rect x={px - 4} y={y + r * 0.42} width="20" height="9" fill={STONE.edge} />
        </g>
      ))}
      <Lotus x={x + r} y={y + r * 0.52} r={r * 0.3} />
    </g>
  );
}

// The course that parts one tier from the next: a dentil band over a run of petals
function Course({ y, width = 800, step = 40 }) {
  const teeth = Array.from({ length: Math.ceil(width / step) + 1 }, (_, i) => (
    <rect key={i} x={i * step} y={y + 10} width={step * 0.5} height="11" />
  ));
  const petals = Array.from({ length: Math.ceil(width / step) + 1 }, (_, i) => (
    <path key={i} d={`M${i * step} ${y + 44} q${step / 2} -30 ${step} 0`} />
  ));
  return (
    <g>
      <rect x="-20" y={y} width={width + 40} height="9" fill={STONE.edge} />
      <g fill={STONE.lit}>{teeth}</g>
      <rect x="-20" y={y + 25} width={width + 40} height="6" fill={STONE.edge} />
      <g fill="none" stroke={STONE.lit} strokeWidth="3">{petals}</g>
    </g>
  );
}

// A pierced screen: the lamp behind it throws the pattern forward
function Jali({ y, h }) {
  const cells = [];
  for (let gx = 0; gx < 10; gx++) {
    for (let gy = 0; gy * 56 < h; gy++) {
      const cx = 40 + gx * 80 + (gy % 2 ? 40 : 0);
      cells.push(<path key={`${gx}-${gy}`} d={`M${cx} ${y + gy * 56 + 8} l22 20 l-22 20 l-22 -20 Z`} />);
    }
  }
  return (
    <g>
      <rect x="-20" y={y} width="840" height={h} fill={STONE.body} />
      <g fill={STONE.deep} stroke={STONE.edge} strokeWidth="2.5">{cells}</g>
    </g>
  );
}

export function KaranaReliefArt() {
  return (
    <svg viewBox="0 0 800 1200" preserveAspectRatio="xMidYMid slice" className="h-full w-full" role="presentation" aria-hidden>
      <defs>
        <linearGradient id="kr-wall" x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0" stopColor={STONE.body} />
          <stop offset="0.5" stopColor={STONE.lit} />
          <stop offset="1" stopColor={STONE.deep} />
        </linearGradient>
        {/* An oil lamp on the floor: the wall is lit from below, so every cut throws upward */}
        <radialGradient id="kr-lamp" cx="0.34" cy="0.94" r="0.78">
          <stop offset="0" stopColor="#F2A541" stopOpacity="0.55" />
          <stop offset="0.38" stopColor="#C9915F" stopOpacity="0.2" />
          <stop offset="1" stopColor="#231811" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect x="0" y="0" width="800" height="1200" fill="url(#kr-wall)" />

      <Jali y={-10} h={210} />
      <Course y={200} />

      <Niche x={95} y={268} w={160} h={330} />
      <Niche x={320} y={268} w={160} h={330} />
      <Niche x={545} y={268} w={160} h={330} />
      <Course y={614} />

      <Niche x={95} y={680} w={160} h={330} />
      <Niche x={320} y={680} w={160} h={330} />
      <Niche x={545} y={680} w={160} h={330} />
      <Course y={1026} />

      {/* the plinth the whole wall stands on */}
      <rect x="-20" y="1092" width="840" height="120" fill={STONE.deep} />
      <rect x="-20" y="1092" width="840" height="12" fill={STONE.edge} />

      <rect className="auth-art-pulse" x="0" y="0" width="800" height="1200" fill="url(#kr-lamp)" style={{ transformOrigin: "34% 94%" }} />
    </svg>
  );
}
