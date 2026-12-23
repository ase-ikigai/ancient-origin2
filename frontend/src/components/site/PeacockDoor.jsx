// The shop's peacock, peeping round a half-open door with a sign on its handle. The room behind it is
// lit by a lamp; everything outside the door frame is clear, so it stands in front of whichever theme
// the shop wears. It leans out and back, blinks, and the sign swings, unless less motion is preferred
// (see .pd-* in index.css).

const FAN = { x: 214, y: 338 };
// Tail feathers, [angle from straight up, length], back row first
const FEATHERS = [
  ...[-24, -4, 16, 36, 56, 76].map((a) => [a, 208]),
  ...[-14, 6, 26, 46, 66, 86].map((a) => [a, 172]),
  ...[-4, 16, 36, 56, 76].map((a) => [a, 134]),
];

export function Feather({ x, y, angle, length }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle})`} data-testid="feather">
      <path d={`M0 0C-5 ${-length * 0.4} -20 ${-length * 0.72} -19 ${-length * 0.88}C-18 ${-length - 8} 18 ${-length - 8} 19 ${-length * 0.88}C20 ${-length * 0.72} 5 ${-length * 0.4} 0 0Z`} fill="url(#pd-plume)" stroke="#0B5B57" strokeOpacity=".35" />
      <path d={`M0 0V${-length * 0.78}`} stroke="#D9B44A" strokeWidth="1.4" strokeLinecap="round" />
      <ellipse cy={-length * 0.88} rx="13" ry="15" fill="#E2A93B" />
      <ellipse cy={-length * 0.87} rx="9.5" ry="11" fill="#17A398" />
      <ellipse cy={-length * 0.855} rx="6" ry="7" fill="#1B2F8F" />
    </g>
  );
}

// Drawn on its own in the holiday pictures too (scripts/holiday-pictures), with its tail fully open, and in
// Prema's film (PremaFilm.jsx), which moves the parts named here. `face` is drawn over the eye
export function Peacock({ feathers = FEATHERS, face = null }) {
  return (
    <g className="pd-peep">
      <g className="pd-fan">{feathers.map(([a, l]) => <Feather key={`${a}-${l}`} {...FAN} angle={a} length={l} />)}</g>
      <g stroke="#C98A2B" strokeWidth="3.4" strokeLinecap="round" fill="none">
        <path className="pd-leg" d="M226 404V426M226 426l-8 5M226 426l9 5" /><path className="pd-leg" d="M246 402V426M246 426l-8 5M246 426l9 5" />
      </g>
      {/* Body and neck in one line, a long S up to the head */}
      <path className="pd-body" d="M190 368C190 330 212 316 226 296C240 276 228 252 229 226C230 203 244 190 262 190C281 190 292 204 290 221C288 238 275 243 270 258C264 278 281 304 281 340C281 384 254 408 228 408C204 408 190 392 190 368Z" fill="url(#pd-neck)" />
      <path d="M196 372C204 346 228 342 240 354C250 366 240 394 216 398C202 396 194 386 196 372Z" fill="#0F7F86" opacity=".75" />
      <path d="M206 366Q220 354 234 364M204 378Q218 368 234 378M208 389Q219 381 230 387" stroke="#7FE0CF" strokeWidth="2" strokeLinecap="round" fill="none" opacity=".8" />
      <g className="pd-head">
        <g className="pd-crest" stroke="#1B2F8F" strokeWidth="2" strokeLinecap="round" fill="#17A398">
          {[[-15, 158], [-7, 150], [2, 147], [11, 150]].map(([dx, y]) => <g key={dx}><path d={`M258 192Q${258 + dx * 0.5} 172 ${258 + dx} ${y}`} fill="none" /><circle cx={258 + dx} cy={y - 3} r="4.4" stroke="#E2A93B" strokeWidth="1.6" /></g>)}
        </g>
        <path d="M287 207Q304 210 312 220Q300 225 286 222Z" fill="#E2A93B" />
        <path d="M288 216Q300 217 311 220" stroke="#A86F1C" strokeWidth="1.3" fill="none" strokeLinecap="round" />
        <path d="M255 205Q268 194 283 204Q270 201 255 205ZM256 221Q269 230 282 220Q269 224 256 221Z" fill="#FFFFFF" stroke="#FFFFFF" strokeWidth="2" strokeLinejoin="round" />
        <g className="pd-eye"><circle cx="270" cy="212" r="6.4" fill="#FFFFFF" /><circle cx="272" cy="212" r="4.2" fill="#14143A" /><circle cx="273.6" cy="210.4" r="1.4" fill="#FFFFFF" /></g>
        {face}
      </g>
    </g>
  );
}

export function PeacockDoor({ className = "" }) {
  return (
    <svg viewBox="0 0 400 470" className={className} role="img" aria-label="Our peacock peeping round a half-open door. The sign on the handle says: Do not disturb!" data-testid="peacock-door">
      <defs>
        <linearGradient id="pd-neck" x1="0" y1="0" x2=".5" y2="1"><stop offset="0" stopColor="#2E5BE0" /><stop offset=".55" stopColor="#1E3FB4" /><stop offset="1" stopColor="#127C8C" /></linearGradient>
        <linearGradient id="pd-plume" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3DBE8B" /><stop offset="1" stopColor="#0E7C74" /></linearGradient>
        <radialGradient id="pd-room" cx=".72" cy=".4" r=".9"><stop offset="0" stopColor="#FFE3A3" /><stop offset=".5" stopColor="#F2B45F" /><stop offset="1" stopColor="#B9683A" /></radialGradient>
        <linearGradient id="pd-leaf" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#9A5730" /><stop offset="1" stopColor="#7A4022" /></linearGradient>
        <clipPath id="pd-opening"><path d="M84 432V108Q84 64 128 64H288Q332 64 332 108V432Z" /></clipPath>
      </defs>

      <path d="M60 436V104Q60 40 124 40H292Q356 40 356 104V436Z" fill="#6B3A20" />
      <path d="M71 436V106Q71 51 126 51H290Q345 51 345 106V436" fill="none" stroke="#D9A24A" strokeWidth="2.4" />
      <g clipPath="url(#pd-opening)">
        <path d="M84 60H332V436H84Z" fill="url(#pd-room)" />
        <path d="M84 412H332V436H84Z" fill="#8A4B2A" opacity=".55" />
        <Peacock />
        {/* The door, opened into the room: its far edge is a little shorter than its hinge side */}
        <path d="M84 436V60H128L204 96V414Z" fill="url(#pd-leaf)" />
        <path d="M204 96L211 99V411L204 414Z" fill="#4E2814" />
        <path d="M100 128Q100 112 114 116L176 134Q188 138 188 150V222L100 218ZM100 240L188 242V384L100 402Z" fill="#8A4B29" stroke="#D9A24A" strokeOpacity=".7" strokeWidth="2" strokeLinejoin="round" />
      </g>
      <path d="M40 436H376Q382 436 382 442V446Q382 452 376 452H40Q34 452 34 446V442Q34 436 40 436Z" fill="#7F4526" />

      <circle cx="182" cy="262" r="8.5" fill="#E8B84F" stroke="#A8762A" strokeWidth="1.5" />
      <g className="pd-sign" data-testid="door-sign">
        <path d="M182 256C172 262 158 276 154 292M182 256C190 264 198 278 202 292" stroke="#B0243C" strokeWidth="2.6" fill="none" strokeLinecap="round" />
        <rect x="128" y="290" width="104" height="66" rx="13" fill="#FFF8EA" stroke="#B0243C" strokeWidth="2.6" />
        <text x="180" y="319" textAnchor="middle" className="pd-words">Do not</text>
        <text x="180" y="342" textAnchor="middle" className="pd-words">disturb!</text>
      </g>
    </svg>
  );
}
