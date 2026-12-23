import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Feather } from "@/components/site/PeacockDoor";

// Prema as the postwoman. She walks in with her satchel, puts three letters in the red letter box, and
// one of them comes back out, towards you, as your notifications. It covers the whole site while it
// plays (movement is in index.css, .pp-*). A press anywhere, or Escape, goes straight to the box.
export const DELIVERY = 4700; // milliseconds, start to finish

const KHAKI = "#C9A468";
const KHAKI_DEEP = "#A8834A";

// Her train, trailing behind: [angle from straight up, length]
const TRAIN = [[-124, 250], [-116, 262], [-108, 268], [-100, 262], [-92, 250], [-120, 200], [-111, 208], [-102, 206], [-94, 198]];

const Blue = () => <linearGradient id="pp-neck" x1="0" y1="0" x2=".5" y2="1"><stop offset="0" stopColor="#2E5BE0" /><stop offset=".6" stopColor="#1E3FB4" /><stop offset="1" stopColor="#127C8C" /></linearGradient>;

function Envelope({ seal = true }) {
  return (
    <g>
      <rect x="-34" y="-23" width="68" height="46" rx="4" fill="#FFF8EA" stroke="#C9A46A" strokeWidth="2" />
      <path d="M-33-21L0 6L33-21" fill="none" stroke="#C9A46A" strokeWidth="2.4" strokeLinejoin="round" />
      {seal && <circle cy="5" r="7" fill="#C22745" />}
    </g>
  );
}

const Leg = ({ x, n }) => (
  <g className={`pp-leg pp-leg-${n}`} style={{ transformOrigin: `${x}px 566px` }}>
    <path d={`M${x} 590V682`} stroke="#C98A2B" strokeWidth="11" strokeLinecap="round" />
    <path d={`M${x - 14} 684H${x + 28}M${x + 2} 682l20-9`} stroke="#C98A2B" strokeWidth="9" strokeLinecap="round" />
    <path d={`M${x - 25} 540H${x + 25}L${x + 22} 614H${x - 22}Z`} fill={KHAKI_DEEP} stroke="#86652F" strokeWidth="2" strokeLinejoin="round" />
  </g>
);

export function PostwomanArt() {
  return (
    <g>
      <g className="pp-train">{TRAIN.map(([a, l]) => <Feather key={a} x={205} y={478} angle={a} length={l} />)}</g>
      <Leg x={232} n={1} />
      <Leg x={278} n={2} />
      {/* Uniform */}
      <path d="M180 470C178 396 206 352 262 348C312 346 332 392 328 456C326 516 304 566 252 568C206 568 182 530 180 470Z" fill={KHAKI} stroke="#86652F" strokeWidth="2.4" />
      <path d="M186 520Q252 546 320 514" stroke="#5E3218" strokeWidth="14" fill="none" /><rect x="286" y="512" width="22" height="20" rx="3" fill="#E8B84F" transform="rotate(-14 297 522)" />
      <path d="M296 366C306 410 308 460 300 508" stroke="#86652F" strokeWidth="2.4" fill="none" /><circle cx="308" cy="412" r="4" fill="#E8B84F" /><circle cx="310" cy="444" r="4" fill="#E8B84F" /><circle cx="308" cy="476" r="4" fill="#E8B84F" />
      {/* Neck, head and cap */}
      <g className="pp-head">
        <path d="M222 372C242 330 262 308 262 268C262 214 292 178 336 178C376 178 402 206 400 240C398 274 372 288 356 306C338 326 336 346 334 376Q276 400 222 372Z" fill="url(#pp-neck)" />
        <path d="M218 374Q276 404 338 376L332 350Q280 374 230 350Z" fill={KHAKI_DEEP} stroke="#86652F" strokeWidth="2" strokeLinejoin="round" />
        <path d="M395 226Q438 232 452 256Q424 264 394 254Z" fill="#E9B044" /><path d="M396 243Q426 245 450 255" stroke="#8E5A14" strokeWidth="2.6" fill="none" strokeLinecap="round" />
        <path d="M396 246Q420 264 436 258Q420 272 396 260Z" fill="#D3143C" />
        <g className="pp-eye"><ellipse cx="362" cy="231" rx="17" ry="18" fill="#FFFFFF" /><circle cx="367" cy="232" r="10.5" fill="#14143A" /><circle cx="371" cy="227" r="3.6" fill="#FFFFFF" /></g>
        <path d="M343 229C344 208 376 204 381 226M343 229l-10-4M346 219l-9-8M354 212l-5-10" stroke="#14143A" strokeWidth="4" strokeLinecap="round" fill="none" />
        <ellipse cx="348" cy="264" rx="14" ry="8" fill="#FF6FA5" opacity=".5" />
        <g className="pp-cap" transform="translate(-4 -12)">
          <g stroke="#1B2F8F" strokeWidth="3" strokeLinecap="round" fill="#17A398">{[[-34, 126], [-16, 110], [4, 104]].map(([dx, y]) => <g key={dx}><path d={`M298 176Q${294 + dx * 0.6} 146 ${284 + dx} ${y}`} fill="none" /><circle cx={284 + dx} cy={y - 5} r="7.500" stroke="#E2A93B" strokeWidth="2.4" /></g>)}</g>
          <path d="M280 190C278 148 312 134 346 138C384 142 402 160 400 188Q340 202 280 190Z" fill={KHAKI} stroke="#86652F" strokeWidth="2.4" />
          <path d="M280 180Q340 196 401 180L401 194Q340 208 280 196Z" fill="#B0243C" />
          <path d="M372 192Q420 186 440 204Q408 212 372 203Z" fill="#3A2415" />
          <circle cx="352" cy="164" r="10" fill="#E8B84F" stroke="#A8762A" strokeWidth="2" /><circle cx="352" cy="164" r="4.5" fill="#B0243C" />
        </g>
      </g>
      {/* Satchel */}
      <path d="M306 368C270 420 232 460 196 486" stroke="#6B3A20" strokeWidth="12" fill="none" />
      <g transform="translate(204 476) rotate(-18)"><Envelope seal={false} /></g><g transform="translate(236 480) rotate(8)"><Envelope seal={false} /></g>
      <path d="M160 484H270Q276 484 275 492L268 560Q266 570 256 570H174Q164 570 162 560L155 492Q154 484 160 484Z" fill="#8A4B29" stroke="#5E3218" strokeWidth="2.4" />
      <path d="M155 488H275L268 526Q215 546 162 526Z" fill="#A8623A" stroke="#5E3218" strokeWidth="2.4" /><rect x="205" y="522" width="20" height="18" rx="4" fill="#E8B84F" stroke="#A8762A" strokeWidth="2" />
    </g>
  );
}

// Her wing, and the letter in it, on their own so that they can reach across to the slot
const Arm = () => (
  <g className="pp-arm">
    <g className="pp-letter"><g transform="translate(446 424) rotate(-6)"><Envelope /></g></g>
    <path d="M276 408C318 440 366 446 408 430" stroke="#152F92" strokeWidth="39" strokeLinecap="round" fill="none" />
    <path d="M276 408C318 440 366 446 408 430" stroke="url(#pp-neck)" strokeWidth="35" strokeLinecap="round" fill="none" />
    <path d="M262 392C284 380 306 392 318 414L306 446C286 444 262 430 252 414Z" fill={KHAKI} stroke="#86652F" strokeWidth="2.4" strokeLinejoin="round" />
    <path d="M404 422L430 410M408 432L436 428M404 440L430 444" stroke="#17A398" strokeWidth="11" strokeLinecap="round" />
  </g>
);

function LetterBox() {
  return (
    <g className="pp-box">
      <rect x="484" y="664" width="136" height="28" rx="6" fill="#241A16" />
      <path d="M494 372H610V666H494Z" fill="url(#pp-red)" />
      <path d="M480 372C482 326 516 308 552 308C588 308 622 326 624 372Z" fill="url(#pp-red)" stroke="#7E1020" strokeWidth="2" />
      <rect x="474" y="366" width="156" height="18" rx="8" fill="#9E1529" />
      <rect x="490" y="404" width="86" height="21" rx="7" fill="#1A0E0C" /><path d="M486 400H580" stroke="#F0717F" strokeWidth="5" strokeLinecap="round" />
      <rect x="508" y="446" width="88" height="74" rx="6" fill="#FFF8EA" stroke="#7E1020" strokeWidth="2.4" />
      <text x="552" y="477" textAnchor="middle" className="pp-words">Post</text><path d="M522 490H582M522 502H566" stroke="#B0243C" strokeWidth="3.4" strokeLinecap="round" opacity=".55" />
      <path d="M508 540H596V640H508Z" fill="none" stroke="#7E1020" strokeWidth="3" opacity=".7" /><circle cx="584" cy="592" r="5" fill="#E8B84F" />
      <path d="M506 392V656" stroke="#FFFFFF" strokeOpacity=".28" strokeWidth="7" strokeLinecap="round" />
    </g>
  );
}

export function Delivery({ onDone }) {
  const skip = useRef(null);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    const from = document.activeElement;
    skip.current.focus({ preventScroll: true });
    const t = setTimeout(() => done.current(), DELIVERY);
    const esc = (e) => e.key === "Escape" && done.current();
    document.addEventListener("keydown", esc);
    return () => {
      clearTimeout(t);
      document.removeEventListener("keydown", esc);
      from?.focus?.({ preventScroll: true });
    };
  }, []);
  // Drawn on the page itself: inside the header, the header's own blur would hold it to the header
  return createPortal(
    <div className="pp-scene no-print fixed inset-0 z-[70] overflow-hidden" role="dialog" aria-label="Prema is bringing your notifications" onClick={() => done.current()} data-testid="delivery">
      <svg viewBox="0 0 660 780" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
        <defs>
          <Blue />
          <linearGradient id="pp-red" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#DE3148" /><stop offset=".6" stopColor="#C21F37" /><stop offset="1" stopColor="#96142A" /></linearGradient>
          <linearGradient id="pd-plume" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3DBE8B" /><stop offset="1" stopColor="#0E7C74" /></linearGradient>
        </defs>
        <path d="M-3000 690H3600V3600H-3000Z" className="pp-ground" />
        <path d="M-3000 690H3600" stroke="#B57A45" strokeWidth="3" />
        <ellipse cx="552" cy="694" rx="92" ry="10" fill="#5A2A12" opacity=".2" />
        <LetterBox />
        <g className="pp-walk">
          <ellipse cx="250" cy="694" rx="120" ry="10" fill="#5A2A12" opacity=".18" />
          <g className="pp-bob"><PostwomanArt /><Arm /></g>
        </g>
        <g className="pp-out" data-testid="letter-out"><Envelope /></g>
      </svg>
      <p className="pp-note" aria-hidden>Prema has post for you</p>
      <button ref={skip} className="pp-skip" data-testid="delivery-skip">Skip</button>
    </div>,
    document.body,
  );
}

// Her face, for the top of the notification box
export const PostwomanFace = ({ className = "" }) => (
  <svg viewBox="236 92 224 224" className={className} aria-hidden data-testid="postwoman">
    <defs><Blue /></defs>
    <PostwomanArt />
  </svg>
);
