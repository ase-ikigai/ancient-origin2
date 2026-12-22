import { createContext, useContext, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { Pause, Play } from "lucide-react";

// The Special requests page's picture: three makers at work on things made to order. A tailor sews a
// coat, a carpenter planes a carved door, and a painter fills in a peacock. Flat and simple, like the
// shop's other scenes. The movement is SVG's own, so it all keeps one time and stops with one button.
// With reduced motion there is none, and the picture is drawn finished.
const INK = "#3A2418";
const WOOD = "#A0693A";
const WOOD_DEEP = "#6B4423";
const CLOTH = "#FBF4E4";
const RED = "#A8322A";
const TEAL = "#1E8088";
const BLUE = "#24407A";
const GOLD = "#E2A93B";
const LEAF = "#2F9E77";

const Still = createContext(false);

// Moves whatever it's put inside: an attribute, or with `turn` a transform. `values` are gone through in
// `dur` seconds, over and over, easing between them unless `even`.
function Move({ a, turn, values, dur, times, even, begin }) {
  if (useContext(Still)) return null;
  const Tag = turn ? "animateTransform" : "animate";
  const ease = even ? {} : { calcMode: "spline", keySplines: values.slice(1).map(() => ".45 0 .55 1").join(";") };
  const when = (times || values.map((_, i) => i / (values.length - 1))).map((t) => +t.toFixed(4)).join(";");
  return <Tag attributeName={turn ? "transform" : a} type={turn} values={values.join(";")} keyTimes={when} dur={`${dur}s`} begin={begin} repeatCount="indefinite" {...ease} />;
}

// The tailor pushes the cloth under the needle, then reaches back for more
const FEED = [0, 0.7, 1];
const CLOTHS = ["M138 298Q190 290 262 298Q270 330 250 352Q214 338 176 352Q150 336 138 298Z", "M142 298Q196 290 266 298Q278 328 260 350Q218 344 182 350Q152 338 142 298Z", "M138 298Q190 290 262 298Q270 330 250 352Q214 338 176 352Q150 336 138 298Z"];
const LEFT = [[178, 291], [202, 291], [178, 291]].map(([x, y]) => ({ x, y, d: `M156 236Q${x - 44} 274 ${x - 4} ${y - 1}` }));
const RIGHT = [[206, 289], [226, 289], [206, 289]].map(([x, y]) => ({ x, y, d: `M206 236Q${x + 6} 262 ${x} ${y - 5}` }));

// The carpenter's plane goes from one end of the plank to the other, and he leans with it
const PLANE = { dur: 2.4, times: [0, 0.58, 1] };
const STROKE = [-52, 40, -52];
const near = (dx) => `M${566 + dx * 0.2} 222Q${548 + dx * 0.6} 262 ${602 + dx} 262`;
const far = (dx) => `M${616 + dx * 0.2} 222Q${642 + dx * 0.6} 238 ${644 + dx} 256`;

// The painter colours one feather after another, stepping along the canvas as she goes. For each: the
// feather's angle, how far up it the brush lands, and how far along she has stepped.
const FEATHERS = [[-70, 62, 0], [-46, 62, 6], [-22, 62, 16], [2, 58, 28], [26, 46, 36], [50, 38, 42]];
const PAINT = 15; // seconds for the whole peacock
const SLOT = 0.145; // the share of that each feather takes
const HELD = 0.95; // when the picture is cleared, to be painted again
const reach = ([angle, up, step], more = 0) => {
  const a = (angle * Math.PI) / 180;
  const x = Math.round(972 + Math.sin(a) * (up + more) - 45 - step);
  const y = Math.round(236 - Math.cos(a) * (up + more) + 27);
  const sag = Math.max(8, 62 - Math.hypot(x - 842, y - 236) * 0.6);
  return { x, y, d: `M842 236Q${Math.round((842 + x) / 2)} ${Math.round((236 + y) / 2 + sag)} ${x} ${y}` };
};
// Every feather is three dabs, up and down it
const DABS = FEATHERS.flatMap((f, i) => [[0.02, 0], [0.05, -20], [0.08, 2], [0.11, -16]].map(([t, more]) => ({ t: i * SLOT + t, step: f[2], ...reach(f, more) })));
const FIRST = { step: FEATHERS[0][2], ...reach(FEATHERS[0]) };
const PATH = [{ ...FIRST, t: 0 }, ...DABS, { ...DABS[DABS.length - 1], t: HELD }, { ...FIRST, t: 1 }];
const BRUSH = { dur: PAINT, times: PATH.map((k) => k.t) };

function Face({ x, y, skin = "#A86B45", blink, children }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="-8" y="20" width="16" height="22" fill={skin} />
      <circle r="27" fill={skin} />
      {[-9, 10].map((cx) => <ellipse key={cx} cx={cx} cy="1" rx="2.6" ry="2.6" fill={INK}><Move a="ry" values={[2.6, 2.6, 0.4, 2.6]} times={[0, 0.94, 0.97, 1]} dur={blink} /></ellipse>)}
      <path d="M-7 12Q1 19 9 12" stroke={INK} strokeWidth="2.4" strokeLinecap="round" fill="none" />
      {children}
    </g>
  );
}
// An arm from the shoulder to the hand. `through` is where it goes: a path and a hand for each moment.
function Arm({ d, sleeve, hand, skin = "#A86B45", through, ...time }) {
  return (
    <>
      <path d={d} stroke={sleeve} strokeWidth="19" strokeLinecap="round" strokeLinejoin="round" fill="none">{through && <Move a="d" values={through.map((k) => k.d)} {...time} />}</path>
      <g>
        {through && <Move turn="translate" values={through.map((k) => `${k.x - hand[0]} ${k.y - hand[1]}`)} {...time} />}
        <circle cx={hand[0]} cy={hand[1]} r="10" fill={skin} />
      </g>
    </>
  );
}

export function MakersScene({ className = "" }) {
  const still = useReducedMotion();
  const svg = useRef(null);
  const [paused, setPaused] = useState(false);
  const pause = () => {
    svg.current[paused ? "unpauseAnimations" : "pauseAnimations"]?.();
    setPaused(!paused);
  };
  const Icon = paused ? Play : Pause;
  return (
    <Still.Provider value={still}>
      <div className={className}>
        <svg viewBox="0 0 1080 420" className="block h-auto w-full" ref={svg} role="img" aria-label="Three makers at work: a tailor sewing a coat, a carpenter planing a carved door, and a painter painting a peacock" data-testid="makers-scene">
          <defs><clipPath id="makers-frame"><rect width="1080" height="420" rx="24" /></clipPath></defs>
          <g clipPath="url(#makers-frame)">
            <rect width="1080" height="420" fill="#F3E3C0" />
            <rect y="334" width="1080" height="86" fill="#D8B57A" />
            <rect y="331" width="1080" height="5" fill="#B8935A" />
            {/* bunting across all three */}
            <path d="M0 34Q180 74 360 34Q540 74 720 34Q900 74 1080 34" stroke={WOOD_DEEP} strokeWidth="2.5" fill="none" />
            {[50, 110, 180, 250, 310, 410, 470, 540, 610, 670, 770, 830, 900, 970, 1030].map((x, i) => {
              const t = (x % 360) / 360;
              const y = 34 + 80 * t * (1 - t);
              return <path key={x} d={`M${x - 14} ${y}H${x + 14}L${x} ${y + 26}Z`} fill={[RED, GOLD, TEAL, BLUE][i % 4]}><Move turn="rotate" values={[-6, 7, -6].map((a) => `${a} ${x} ${y}`)} dur={2.6 + (i % 3) * 0.5} /></path>;
            })}

            {/* the tailor */}
            <g data-testid="tailor">
              <g>
                <path d="M52 128V336M30 336H74" stroke={WOOD_DEEP} strokeWidth="6" strokeLinecap="round" />
                <path d="M52 122Q34 132 22 146L18 262H86L82 146Q70 132 52 122Z" fill={RED} />
                <path d="M52 124V262M40 128L52 152L64 128" stroke={GOLD} strokeWidth="3.5" fill="none" />
                {[172, 196, 220, 244].map((y) => <circle key={y} cx="60" cy={y} r="3" fill={GOLD} />)}
              </g>
              <path d="M154 330H178L174 388H158ZM184 330H208L204 388H188Z" fill={CLOTH} />
              <path d="M152 394Q152 384 166 384H176V394Z" fill={INK} />
              <path d="M182 394Q182 384 196 384H206V394Z" fill={INK}><Move turn="rotate" values={["0 206 394", "9 206 394", "0 206 394"]} dur={0.6} /></path>
              <path d="M150 224Q180 204 212 224L222 336H140Z" fill={TEAL} />
              <Face x={181} y={174} blink={4.3}>
                <Move turn="translate" values={["181 174", "183 177", "181 174"]} dur={1.8} />
                <path d="M-28-6Q-28-34 0-34Q28-34 28-6Q0-20-28-6Z" fill={CLOTH} stroke="#CDBE9C" strokeWidth="1.5" />
                <path d="M-10 9Q0 3 11 9" stroke={INK} strokeWidth="4" strokeLinecap="round" fill="none" />
                <path d="M-17 1A8 8 0 1 0-1 1A8 8 0 1 0-17 1M2 1A8 8 0 1 0 18 1A8 8 0 1 0 2 1" stroke={INK} strokeWidth="1.8" fill="none" />
              </Face>
              <path d="M160 224Q168 262 176 288M202 224Q196 262 190 288" stroke={GOLD} strokeWidth="5" fill="none" />
              {/* machine, table and cloth */}
              <path d="M226 286V250Q226 238 238 238H306Q318 238 318 250V286H300V262H252V286Z" fill={INK} />
              <circle cx="324" cy="260" r="15" fill="none" stroke={INK} strokeWidth="5" />
              <path d="M324 247V273M311 260H337" stroke={INK} strokeWidth="2.5"><Move turn="rotate" values={["0 324 260", "360 324 260"]} dur={0.9} even /></path>
              <path d="M244 249H296" stroke={GOLD} strokeWidth="3" strokeLinecap="round" />
              <rect x="262" y="226" width="12" height="13" rx="2" fill={RED} />
              <path d="M268 226Q246 222 239 240V282" stroke={GOLD} strokeWidth="1.6" fill="none"><Move a="d" values={["M268 226Q246 222 239 240V282", "M268 226Q250 214 239 234V288", "M268 226Q246 222 239 240V282"]} dur={0.3} /></path>
              <path d="M239 278V292" stroke="#8b8f98" strokeWidth="3.5"><Move turn="translate" values={["0 -4", "0 6", "0 -4"]} dur={0.3} /></path>
              <path d="M138 298Q190 290 262 298Q270 330 250 352Q214 338 176 352Q150 336 138 298Z" fill={RED}><Move a="d" values={CLOTHS} dur={1.8} times={FEED} /></path>
              {/* the seam he has sewn runs on along the cloth */}
              <path d="M148 322Q200 332 260 320" stroke={GOLD} strokeWidth="3.5" strokeDasharray="9 7" fill="none"><Move a="stroke-dashoffset" values={[32, 0]} dur={1.2} even /></path>
              <rect x="118" y="298" width="226" height="13" rx="3" fill={WOOD} />
              <path d="M136 311L126 392M326 311L336 392M131 352H331" stroke={WOOD_DEEP} strokeWidth="8" strokeLinecap="round" />
              <Arm d={LEFT[1].d} sleeve={TEAL} hand={[202, 291]} through={LEFT} dur={1.8} times={FEED} />
              <Arm d={RIGHT[1].d} sleeve={TEAL} hand={[226, 289]} through={RIGHT} dur={1.8} times={FEED} />
            </g>

            {/* the carpenter */}
            <g data-testid="carpenter">
              <g transform="translate(396 120)">
                <rect width="82" height="216" rx="3" fill={WOOD} stroke={WOOD_DEEP} strokeWidth="5" />
                {[14, 114].map((y) => (
                  <g key={y} transform={`translate(41 ${y + 42})`}>
                    <rect x="-28" y="-40" width="56" height="82" fill="#8A572D" />
                    {[0, 60, 120, 180, 240, 300].map((a) => <ellipse key={a} transform={`rotate(${a})`} cy="-14" rx="6" ry="13" fill="#C08850" />)}
                    <circle r="6" fill={GOLD} />
                  </g>
                ))}
                <circle cx="72" cy="110" r="4" fill={GOLD} />
              </g>
              <path d="M563 330H617L614 386H596L590 346L584 386H566Z" fill={BLUE} />
              <path d="M558 394Q558 383 572 383H586V394ZM594 394V383H608Q622 383 622 394Z" fill={INK} />
              <g transform="translate(0 336)">
                <g>
                  <Move turn="skewX" values={[5.2, -4, 5.2]} {...PLANE} />
                  <g transform="translate(0 -336)">
                    <path d="M556 210Q590 192 624 210L632 336H548Z" fill={GOLD} />
                    <path d="M570 236H610L616 336H564Z" fill={BLUE} />
                    <path d="M574 238L570 204M608 238L612 204" stroke={BLUE} strokeWidth="6" />
                    <Face x={590} y={160} skin="#8E5634" blink={5.1}>
                      <path d="M-27-4Q-30-32 0-33Q30-32 27-4Q18-18 0-18Q-18-18-27-4Z" fill={INK} />
                      <path d="M-13 9Q0 2 14 9Q0 13-13 9Z" fill={INK} />
                      <path d="M22-10L40-20" stroke={RED} strokeWidth="5" strokeLinecap="round" />
                    </Face>
                  </g>
                </g>
              </g>
              <rect x="500" y="290" width="216" height="13" rx="2" fill="#C08850" />
              <rect x="488" y="303" width="240" height="14" rx="3" fill={WOOD_DEEP} />
              <path d="M508 317V394M708 317V394M508 360H708" stroke={WOOD_DEEP} strokeWidth="11" strokeLinecap="round" />
              <g>
                <Move turn="translate" values={STROKE.map((dx) => `${dx} 0`)} {...PLANE} />
                <rect x="592" y="274" width="66" height="16" rx="3" fill={INK} />
                <path d="M636 274Q640 256 650 262V274Z" fill={WOOD} />
                <path d="M600 274Q596 258 608 260L614 274Z" fill={WOOD} />
                {/* a shaving curls up as he pushes */}
                <g transform="translate(622 274)"><g><Move turn="scale" values={[0, 1.25, 0, 0]} times={[0, 0.56, 0.6, 1]} dur={PLANE.dur} /><path d="M0 0q-10-18 6-22t8 13q-6 5-8-2" stroke="#EBCB95" strokeWidth="4" strokeLinecap="round" fill="none" /></g></g>
              </g>
              <Arm d={near(0)} sleeve={GOLD} skin="#8E5634" hand={[606, 263]} through={STROKE.map((dx) => ({ x: 606 + dx, y: 263, d: near(dx) }))} {...PLANE} />
              <Arm d={far(0)} sleeve={GOLD} skin="#8E5634" hand={[645, 260]} through={STROKE.map((dx) => ({ x: 645 + dx, y: 260, d: far(dx) }))} {...PLANE} />
              {/* and drops to the floor with the others */}
              {!still && (
                <g opacity="0">
                  <Move a="opacity" values={[0, 0, 1, 1, 0]} times={[0, 0.57, 0.6, 0.94, 1]} dur={PLANE.dur} even />
                  <Move turn="translate" values={["668 262", "668 262", "704 236", "742 398", "742 398"]} times={[0, 0.58, 0.68, 0.92, 1]} dur={PLANE.dur} />
                  <path d="M0 0q6-12 14-2t-6 6" stroke="#EBCB95" strokeWidth="4" fill="none"><Move turn="rotate" values={[0, 0, 300, 300]} times={[0, 0.58, 0.92, 1]} dur={PLANE.dur} /></path>
                </g>
              )}
              {[[520, 398], [560, 404], [610, 397], [662, 405]].map(([x, y]) => <path key={x} d={`M${x} ${y}q6-12 14-2t-6 6`} stroke="#EBCB95" strokeWidth="4" fill="none" />)}
            </g>

            {/* the painter */}
            <g data-testid="painter">
              <path d="M930 110L894 398M1000 110L1040 398M965 100V120" stroke={WOOD_DEEP} strokeWidth="8" strokeLinecap="round" />
              <rect x="890" y="122" width="154" height="176" rx="3" fill={CLOTH} stroke={WOOD} strokeWidth="7" />
              <rect x="884" y="298" width="166" height="11" rx="3" fill={WOOD_DEEP} />
              <g transform="translate(972 236)">
                {FEATHERS.map(([angle], i) => {
                  const at = i * SLOT + 0.02;
                  return (
                    <g key={angle} transform={`rotate(${angle})`}>
                      <path d="M0 0L-10-66Q0-88 10-66Z" fill="none" stroke="#CDBE9C" strokeWidth="1.5" />
                      <g data-testid="feather">
                        <Move a="opacity" values={[0, 0, 1, 1, 0]} times={[0, at, at + 0.09, HELD, 1]} dur={PAINT} even />
                        <path d="M0 0L-10-66Q0-88 10-66Z" fill={i % 2 ? TEAL : LEAF} />
                        <circle cy="-66" r="8" fill={GOLD} /><circle cy="-66" r="4" fill={BLUE} />
                      </g>
                    </g>
                  );
                })}
                <path d="M-14 42Q-26 6-8-6Q-4-18-8-28Q-4-40 6-34Q14-28 8-14Q22 10 12 42Z" fill={BLUE} />
                <circle cx="1" cy="-28" r="2.4" fill={CLOTH} /><path d="M-7-30L-17-26L-7-24Z" fill={GOLD} />
                <path d="M0-37V-48M5-37L10-47" stroke={BLUE} strokeWidth="2" />
              </g>
              <g>
                <Move turn="translate" values={PATH.map((k) => `${k.step} 0`)} {...BRUSH} />
                <path d="M790 224Q820 204 852 224L866 392H776Z" fill={RED} />
                <path d="M778 366H864L866 392H776Z" fill={GOLD} />
                <path d="M796 222Q824 262 850 222L866 300Q830 262 796 222Z" fill={GOLD} />
                <Face x={821} y={174} skin="#B87B52" blink={3.7}>
                  <path d="M-29 26Q-38-34 0-34Q38-34 29 26Q26 4 20-12Q-2-6-20-14Q-26 4-29 26Z" fill={INK} />
                  <circle cx="-25" cy="22" r="13" fill={INK} />
                  <circle cy="-8" cx="1" r="2.8" fill={RED} />
                </Face>
                <g>
                  <Move turn="translate" values={PATH.map((k) => `${k.x - FIRST.x} ${k.y - FIRST.y}`)} {...BRUSH} />
                  <path d={`M${FIRST.x} ${FIRST.y}l36-22`} stroke={WOOD_DEEP} strokeWidth="4.5" strokeLinecap="round" />
                  <path d={`M${FIRST.x + 34} ${FIRST.y - 20}l11-7`} stroke={TEAL} strokeWidth="8" strokeLinecap="round">
                    <Move a="stroke" values={[...FEATHERS.map((_, i) => (i % 2 ? TEAL : LEAF)), TEAL]} times={[...FEATHERS.map((_, i) => i * SLOT), 1]} dur={PAINT} even />
                  </path>
                </g>
                <Arm d={FIRST.d} sleeve={RED} skin="#B87B52" hand={[FIRST.x, FIRST.y]} through={PATH} {...BRUSH} />
                <Arm d="M800 236Q786 282 818 298" sleeve={RED} skin="#B87B52" hand={[822, 299]} />
                <path d="M818 304Q816 284 846 284Q878 286 874 306Q868 322 842 320Q820 318 818 304Z" fill={WOOD} />
                {[[832, 298, RED], [846, 293, GOLD], [860, 299, TEAL], [850, 309, BLUE]].map(([x, y, c]) => <circle key={x} cx={x} cy={y} r="4.6" fill={c} />)}
              </g>
            </g>
          </g>
        </svg>
        {!still && (
          <div className="mt-1 flex justify-end">
            <button type="button" onClick={pause} className="flex min-h-11 items-center gap-2 text-[16px] text-ao-muted hover:text-ao-accent" data-testid="makers-pause"><Icon className="h-4 w-4" aria-hidden="true" />{paused ? "Play the animation" : "Pause the animation"}</button>
          </div>
        )}
      </div>
    </Still.Provider>
  );
}
