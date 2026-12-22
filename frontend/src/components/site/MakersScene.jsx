import { motion, useReducedMotion } from "framer-motion";

// The Special requests page's picture: three makers at work on things made to order. A tailor sews a
// coat, a carpenter planes a carved door, and a painter fills in a peacock. Flat and simple, like the
// shop's other scenes; the hands move gently, or not at all with reduced motion.
const INK = "#3A2418";
const WOOD = "#A0693A";
const WOOD_DEEP = "#6B4423";
const CLOTH = "#FBF4E4";
const RED = "#A8322A";
const TEAL = "#1E8088";
const BLUE = "#24407A";
const GOLD = "#E2A93B";

function Face({ x, y, skin = "#A86B45", children }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="-8" y="20" width="16" height="22" fill={skin} />
      <circle r="27" fill={skin} />
      <circle cx="-9" cy="1" r="2.6" fill={INK} />
      <circle cx="10" cy="1" r="2.6" fill={INK} />
      <path d="M-7 12Q1 19 9 12" stroke={INK} strokeWidth="2.4" strokeLinecap="round" fill="none" />
      {children}
    </g>
  );
}
const Arm = ({ d, sleeve, hand }) => (
  <>
    <path d={d} stroke={sleeve} strokeWidth="19" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    <circle cx={hand[0]} cy={hand[1]} r="10" fill={hand[2] || "#A86B45"} />
  </>
);

export function MakersScene({ className = "" }) {
  const still = useReducedMotion();
  const go = (to, duration) => (still ? {} : { animate: to, transition: { duration, repeat: Infinity, repeatType: "mirror", ease: "easeInOut" } });
  return (
    <svg viewBox="0 0 1080 420" className={className} role="img" aria-label="Three makers at work: a tailor sewing a coat, a carpenter planing a carved door, and a painter painting a peacock" data-testid="makers-scene">
      <defs><clipPath id="makers-frame"><rect width="1080" height="420" rx="24" /></clipPath></defs>
      <g clipPath="url(#makers-frame)">
        <rect width="1080" height="420" fill="#F3E3C0" />
        <rect y="334" width="1080" height="86" fill="#D8B57A" />
        <rect y="331" width="1080" height="5" fill="#B8935A" />
        {/* bunting across all three */}
        <path d="M0 34Q180 74 360 34T720 34T1080 34" stroke={WOOD_DEEP} strokeWidth="2.5" fill="none" />
        {[50, 110, 180, 250, 310, 410, 470, 540, 610, 670, 770, 830, 900, 970, 1030].map((x, i) => {
          const t = (x % 360) / 360;
          const y = 34 + 80 * t * (1 - t);
          return <path key={x} d={`M${x - 14} ${y}H${x + 14}L${x} ${y + 26}Z`} fill={[RED, GOLD, TEAL, BLUE][i % 4]} />;
        })}

        {/* the tailor */}
        <g data-testid="tailor">
          <g>
            <path d="M52 128V336M30 336H74" stroke={WOOD_DEEP} strokeWidth="6" strokeLinecap="round" />
            <path d="M52 122Q34 132 22 146L18 262H86L82 146Q70 132 52 122Z" fill={RED} />
            <path d="M52 124V262M40 128L52 152L64 128" stroke={GOLD} strokeWidth="3.5" fill="none" />
            {[172, 196, 220, 244].map((y) => <circle key={y} cx="60" cy={y} r="3" fill={GOLD} />)}
          </g>
          <path d="M150 224Q180 204 212 224L222 336H140Z" fill={TEAL} />
          <Face x={181} y={174}>
            <path d="M-28-6Q-28-34 0-34Q28-34 28-6Q0-20-28-6Z" fill={CLOTH} stroke="#CDBE9C" strokeWidth="1.5" />
            <path d="M-10 9Q0 3 11 9" stroke={INK} strokeWidth="4" strokeLinecap="round" fill="none" />
            <path d="M-17 1A8 8 0 1 0-1 1A8 8 0 1 0-17 1M2 1A8 8 0 1 0 18 1A8 8 0 1 0 2 1" stroke={INK} strokeWidth="1.8" fill="none" />
          </Face>
          <path d="M160 224Q168 262 176 288M202 224Q196 262 190 288" stroke={GOLD} strokeWidth="5" fill="none" />
          {/* machine, table and cloth */}
          <path d="M226 286V250Q226 238 238 238H306Q318 238 318 250V286H300V262H252V286Z" fill={INK} />
          <circle cx="324" cy="260" r="15" fill="none" stroke={INK} strokeWidth="5" />
          <path d="M324 247V273M311 260H337" stroke={INK} strokeWidth="2.5" />
          <path d="M244 249H296" stroke={GOLD} strokeWidth="3" strokeLinecap="round" />
          <rect x="262" y="226" width="12" height="13" rx="2" fill={RED} />
          <motion.path d="M239 280V298" stroke="#8b8f98" strokeWidth="3.5" {...go({ y: [0, 6] }, 0.35)} />
          <path d="M138 298Q190 290 262 298Q270 330 250 352Q214 338 176 352Q150 336 138 298Z" fill={RED} />
          <path d="M142 306Q200 298 258 306" stroke={GOLD} strokeWidth="4" fill="none" />
          <rect x="118" y="298" width="226" height="13" rx="3" fill={WOOD} />
          <path d="M136 311L126 392M326 311L336 392M131 352H331" stroke={WOOD_DEEP} strokeWidth="8" strokeLinecap="round" />
          <motion.g {...go({ x: [0, 5] }, 0.9)}>
            <Arm d="M156 236Q146 272 190 290" sleeve={TEAL} hand={[194, 291]} />
            <Arm d="M206 236Q222 262 218 284" sleeve={TEAL} hand={[219, 289]} />
          </motion.g>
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
          <path d="M556 210Q590 192 624 210L632 336H548Z" fill={GOLD} />
          <path d="M572 236H610V336H566Z" fill={BLUE} />
          <path d="M574 238L570 204M608 238L612 204" stroke={BLUE} strokeWidth="6" />
          <Face x={590} y={160} skin="#8E5634">
            <path d="M-27-4Q-30-32 0-33Q30-32 27-4Q18-18 0-18Q-18-18-27-4Z" fill={INK} />
            <path d="M-13 9Q0 2 14 9Q0 13-13 9Z" fill={INK} />
            <path d="M22-10L40-20" stroke={RED} strokeWidth="5" strokeLinecap="round" />
          </Face>
          <rect x="500" y="290" width="216" height="13" rx="2" fill="#C08850" />
          <rect x="488" y="303" width="240" height="14" rx="3" fill={WOOD_DEEP} />
          <path d="M508 317V394M708 317V394M508 360H708" stroke={WOOD_DEEP} strokeWidth="11" strokeLinecap="round" />
          <motion.g {...go({ x: [-12, 34] }, 1.3)}>
            <rect x="592" y="274" width="66" height="16" rx="3" fill={INK} />
            <path d="M636 274Q640 256 650 262V274Z" fill={WOOD} />
            <path d="M600 274Q596 258 608 260L614 274Z" fill={WOOD} />
            <path d="M620 272q-8-16 6-18t6 12" stroke="#EBCB95" strokeWidth="4" fill="none" />
            <Arm d="M566 222Q552 256 602 262" sleeve={GOLD} hand={[606, 263, "#8E5634"]} />
            <Arm d="M616 222Q646 236 644 256" sleeve={GOLD} hand={[645, 260, "#8E5634"]} />
          </motion.g>
          {[[520, 398], [560, 404], [610, 397], [662, 405]].map(([x, y]) => <path key={x} d={`M${x} ${y}q6-12 14-2t-6 6`} stroke="#EBCB95" strokeWidth="4" fill="none" />)}
        </g>

        {/* the painter */}
        <g data-testid="painter">
          <path d="M930 110L894 398M1000 110L1040 398M965 100V120" stroke={WOOD_DEEP} strokeWidth="8" strokeLinecap="round" />
          <rect x="890" y="122" width="154" height="176" rx="3" fill={CLOTH} stroke={WOOD} strokeWidth="7" />
          <rect x="884" y="298" width="166" height="11" rx="3" fill={WOOD_DEEP} />
          <g transform="translate(972 236)">
            {[-70, -46, -22, 2, 26, 50].map((a, i) => (
              <g key={a} transform={`rotate(${a})`}>
                <path d="M0 0L-10-66Q0-88 10-66Z" fill={i % 2 ? TEAL : "#2F9E77"} />
                <circle cy="-66" r="8" fill={GOLD} /><circle cy="-66" r="4" fill={BLUE} />
              </g>
            ))}
            <path d="M-14 42Q-26 6-8-6Q-4-18-8-28Q-4-40 6-34Q14-28 8-14Q22 10 12 42Z" fill={BLUE} />
            <circle cx="1" cy="-28" r="2.4" fill={CLOTH} /><path d="M-7-30L-17-26L-7-24Z" fill={GOLD} />
            <path d="M0-37V-48M5-37L10-47" stroke={BLUE} strokeWidth="2" />
          </g>
          <path d="M790 224Q820 204 852 224L866 392H776Z" fill={RED} />
          <path d="M778 366H864L866 392H776Z" fill={GOLD} />
          <path d="M796 222Q824 262 850 222L866 300Q830 262 796 222Z" fill={GOLD} />
          <Face x={821} y={174} skin="#B87B52">
            <path d="M-29 26Q-38-34 0-34Q38-34 29 26Q26 4 20-12Q-2-6-20-14Q-26 4-29 26Z" fill={INK} />
            <circle cx="-25" cy="22" r="13" fill={INK} />
            <circle cy="-8" cx="1" r="2.8" fill={RED} />
          </Face>
          <motion.g style={{ originX: "842px", originY: "236px" }} {...go({ y: [0, -14], x: [0, 5] }, 1.1)}>
            <path d="M890 238L918 220" stroke={WOOD_DEEP} strokeWidth="4.5" strokeLinecap="round" />
            <path d="M914 223L926 214" stroke={TEAL} strokeWidth="8" strokeLinecap="round" />
            <Arm d="M842 236Q868 262 888 242" sleeve={RED} hand={[891, 239, "#B87B52"]} />
          </motion.g>
          <Arm d="M800 236Q786 282 818 298" sleeve={RED} hand={[822, 299, "#B87B52"]} />
          <path d="M818 304Q816 284 846 284Q878 286 874 306Q868 322 842 320Q820 318 818 304Z" fill={WOOD} />
          {[[832, 298, RED], [846, 293, GOLD], [860, 299, TEAL], [850, 309, BLUE]].map(([x, y, c]) => <circle key={x} cx={x} cy={y} r="4.6" fill={c} />)}
        </g>
      </g>
    </svg>
  );
}
