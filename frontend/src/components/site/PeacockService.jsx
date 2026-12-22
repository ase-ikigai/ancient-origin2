import { Feather } from "@/components/site/PeacockDoor";

// The shop's peacock at your service: suit, bow tie, a towel over its arm, and sunglasses it lowers to
// give you a look. The lid on its tray lifts to show what is being served, which is the terms. Clear
// all round, so it stands in front of whichever theme the shop wears (movement is in index.css, .pd-*).

// Tail feathers, [angle from straight up, length], back row first
const FEATHERS = [
  ...[-78, -58, -38, -19, 0, 19, 38, 58, 78].map((a) => [a, 188]),
  ...[-68, -48, -28, -9, 9, 28, 48, 68].map((a) => [a, 154]),
];

function Head() {
  return (
    <g className="pd-tilt">
      <g className="pd-tuft" stroke="#1B2F8F" strokeWidth="2.2" strokeLinecap="round" fill="#17A398">
        {[[-22, 88], [-8, 79], [8, 79], [22, 88]].map(([dx, y]) => <g key={dx}><path d={`M200 122Q${200 + dx * 0.4} 104 ${200 + dx} ${y}`} fill="none" /><circle cx={200 + dx} cy={y - 4} r="5" stroke="#E2A93B" strokeWidth="1.8" /></g>)}
      </g>
      <path d="M200 112C228 112 245 132 245 157C245 180 233 192 229 208C226 222 230 240 236 258H164C170 240 174 222 171 208C167 192 155 180 155 157C155 132 172 112 200 112Z" fill="url(#ps-neck)" />
      {/* Eyes half shut, looking sideways over the glasses */}
      {[180, 220].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy="152" rx="13.5" ry="11.5" fill="#FFFFFF" />
          <circle cx={x + 5} cy="154" r="5.4" fill="#14143A" />
          <circle cx={x + 6.8} cy="152.4" r="1.6" fill="#FFFFFF" />
          <path d={`M${x - 15} 151A15 13 0 0 1 ${x + 15} 151Z`} fill="#2447B8" />
          <path d={`M${x - 14} 151H${x + 14}`} stroke="#14143A" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      ))}
      <path d="M167 137L191 139" stroke="#14143A" strokeWidth="4.4" strokeLinecap="round" />
      <path className="pd-brow" d="M208 132Q220 121 234 130" stroke="#14143A" strokeWidth="4.4" strokeLinecap="round" fill="none" />
      {/* The beak, with its smile on one side only */}
      <path d="M185 181Q200 171 215 181Q213 200 201 210Q188 200 185 181Z" fill="#E9B044" />
      <path d="M190 194Q204 201 222 187" stroke="#8E5A14" strokeWidth="2.6" strokeLinecap="round" fill="none" />
      <g className="pd-shades" data-testid="sunglasses">
        <path d="M158 164L168 168M242 164L232 168M193 170Q200 166 207 170" stroke="#0E0E1C" strokeWidth="4" strokeLinecap="round" fill="none" />
        <path d="M163 164H196V171C196 183 189 189 180 189C170 189 163 182 163 171ZM204 164H237V171C237 182 230 189 220 189C211 189 204 183 204 171Z" fill="#14142A" stroke="#0E0E1C" strokeWidth="3" strokeLinejoin="round" />
        <path d="M170 170L178 181M211 170L219 181" stroke="#FFFFFF" strokeOpacity=".55" strokeWidth="3" strokeLinecap="round" />
      </g>
    </g>
  );
}

function Suit() {
  return (
    <g>
      <path d="M122 402C118 330 122 282 164 260L200 250L236 260C278 282 282 330 278 402Z" fill="#232A4D" />
      <path d="M172 254L200 346L228 254L200 246Z" fill="#FFFFFF" />
      <path d="M172 252L154 270L166 288L158 296L200 356V338ZM228 252L246 270L234 288L242 296L200 356V338Z" fill="#323B68" stroke="#171C38" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M200 264L176 253Q171 264 176 277ZM200 264L224 253Q229 264 224 277Z" fill="#C22745" stroke="#8E1B30" strokeWidth="1.6" strokeLinejoin="round" />
      <rect x="194" y="257" width="12" height="15" rx="4" fill="#A51E39" />
      <circle cx="200" cy="288" r="2.4" fill="#232A4D" /><circle cx="200" cy="304" r="2.4" fill="#232A4D" />
      <circle cx="200" cy="370" r="4" fill="#E2A93B" />
      <path d="M240 312L246 300L252 309L259 301L262 313Z" fill="#E2A93B" />
    </g>
  );
}

function Tray() {
  return (
    <g className="pd-tray" data-testid="tray">
      <path d="M262 290C286 300 300 318 306 330C318 318 320 298 320 276" stroke="#1A2040" strokeWidth="31" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M262 290C286 300 300 318 306 330C318 318 320 298 320 276" stroke="#2B3360" strokeWidth="27" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <rect x="304" y="258" width="32" height="13" rx="4" fill="#FFFFFF" />
      <path d="M306 258Q298 244 302 236H338Q342 244 334 258Z" fill="#2E5BE0" />
      <path d="M314 256V240M326 256V240" stroke="#1E3FB4" strokeWidth="2" strokeLinecap="round" />
      <g data-testid="scroll">
        <rect x="290" y="204" width="60" height="20" rx="10" fill="#FFF8EA" stroke="#CBB07A" strokeWidth="1.6" />
        <path d="M340 209Q345 214 340 219" stroke="#CBB07A" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        <rect x="314" y="203" width="9" height="22" rx="2" fill="#C22745" />
      </g>
      <g className="pd-lid">
        <path d="M280 226C280 198 296 184 320 184C344 184 360 198 360 226Z" fill="url(#ps-silver)" stroke="#8C96A8" strokeWidth="1.6" />
        <path d="M292 214Q296 197 310 193" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" fill="none" />
        <circle cx="320" cy="179" r="6" fill="#E8B84F" stroke="#A8762A" strokeWidth="1.5" />
      </g>
      <rect x="268" y="225" width="104" height="10" rx="5" fill="#D5DBE6" stroke="#8C96A8" strokeWidth="1.6" />
    </g>
  );
}

export function PeacockService({ className = "" }) {
  return (
    <svg viewBox="0 0 400 470" className={className} role="img" aria-label="Our peacock in a suit, looking at you over its sunglasses, with the terms on a silver tray. The sign says: At your service, terms apply." data-testid="peacock-service">
      <defs>
        <linearGradient id="ps-neck" x1="0" y1="0" x2=".4" y2="1"><stop offset="0" stopColor="#2E5BE0" /><stop offset=".6" stopColor="#1E3FB4" /><stop offset="1" stopColor="#127C8C" /></linearGradient>
        <linearGradient id="pd-plume" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3DBE8B" /><stop offset="1" stopColor="#0E7C74" /></linearGradient>
        <linearGradient id="ps-silver" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#F4F7FB" /><stop offset="1" stopColor="#AEB8C9" /></linearGradient>
      </defs>
      <g className="pd-tail">{FEATHERS.map(([a, l]) => <Feather key={`${a}-${l}`} x={200} y={286} angle={a} length={l} />)}</g>
      <Suit />
      <Head />
      <Tray />
      {/* The other arm, folded, with a towel over it */}
      <path d="M138 292C120 312 114 336 124 352C140 360 164 358 184 352" stroke="#1A2040" strokeWidth="31" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M138 292C120 312 114 336 124 352C140 360 164 358 184 352" stroke="#2B3360" strokeWidth="27" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M130 336Q148 344 168 338L172 392Q150 400 128 392Z" fill="#FFFFFF" stroke="#D3D8E2" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M131 380Q150 388 171 380" stroke="#C22745" strokeWidth="2.6" fill="none" />

      <rect x="44" y="396" width="312" height="52" rx="8" fill="#8A4B29" />
      <rect x="30" y="388" width="340" height="15" rx="7.5" fill="#A8623A" />
      <g data-testid="service-sign">
        <rect x="112" y="408" width="176" height="54" rx="12" fill="#FFF8EA" stroke="#D9A24A" strokeWidth="2.6" />
        <text x="200" y="430" textAnchor="middle" className="pd-words">At your service</text>
        <text x="200" y="453" textAnchor="middle" className="pd-small">*terms apply</text>
      </g>
      <g className="pd-bell">
        <path d="M58 384C58 366 68 359 80 359C92 359 102 366 102 384Z" fill="#E8B84F" stroke="#A8762A" strokeWidth="1.6" />
        <circle cx="80" cy="355" r="4.4" fill="#A8762A" />
      </g>
      <rect x="52" y="382" width="56" height="7" rx="3.5" fill="#5E3218" />
    </svg>
  );
}
