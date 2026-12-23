import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence, useInView, useReducedMotion } from "framer-motion";
import { RotateCcw } from "lucide-react";
import { Feather } from "@/components/site/PeacockDoor";
import { SPRING } from "@/lib/motion";

// Prema, the shop's peacock and brand ambassador. She asks whether you think she can't wear sarees,
// twirls, and is wearing one, with everything that goes with it. One drawing: the plain peacock, and
// on top of it her hair, clothes, jewellery and make-up in layers (.pr-on) that come on in turn once
// she is `dressed` (movement is in index.css, .pr-*).

// Tail feathers, [angle from straight up, length], back row first
const FEATHERS = [
  ...[-86, -69, -52, -35, -17, 0, 17, 35, 52, 69, 86].map((a) => [a, 238]),
  ...[-78, -60, -43, -26, -9, 9, 26, 43, 60, 78].map((a) => [a, 198]),
];
const GOLD = "#E8B23A";
const GOLD_EDGE = "#A8731A";
const SILK = "#C2185B";
const SILK_DEEP = "#8E1145";

// A layer of what she puts on: `after` is how long after the twirl it lands, in seconds
const On = ({ after = 0, kind = "", children, ...rest }) => <g className={`pr-on ${kind}`} style={{ "--after": `${after}s` }} {...rest}>{children}</g>;

// Her wings are her arms: one on her hip, one raised
function Wing({ raised }) {
  return raised ? (
    <g>
      <path d="M312 318C352 330 384 322 398 292C408 270 408 250 404 232" stroke="url(#pr-neck)" strokeWidth="34" strokeLinecap="round" fill="none" />
      <path d="M404 238C392 226 388 208 392 192M404 236C404 220 406 204 412 188M406 238C416 228 426 216 432 204" stroke="#17A398" strokeWidth="11" strokeLinecap="round" fill="none" />
    </g>
  ) : (
    <g>
      <path d="M168 318C126 332 106 362 116 386C124 404 150 408 180 404" stroke="url(#pr-neck)" strokeWidth="34" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M176 396L204 392M178 405L208 405M176 413L202 418" stroke="#17A398" strokeWidth="9" strokeLinecap="round" fill="none" />
    </g>
  );
}

const Bangles = ({ at }) => at.map(([x, y, a], i) => <ellipse key={y + x} cx={x} cy={y} rx="20" ry="5.5" fill="none" stroke={i % 2 ? "#C22745" : GOLD} strokeWidth="5.5" transform={`rotate(${a} ${x} ${y})`} />);

function Jhumka({ x }) {
  return (
    <g className="pr-swing" style={{ transformOrigin: `${x}px 196px` }}>
      <circle cx={x} cy="198" r="7.5" fill={GOLD} stroke={GOLD_EDGE} strokeWidth="1.6" /><circle cx={x} cy="198" r="3" fill="#C22745" />
      <path d={`M${x - 13} 224C${x - 13} 210 ${x - 7} 206 ${x} 206C${x + 7} 206 ${x + 13} 210 ${x + 13} 224Z`} fill={GOLD} stroke={GOLD_EDGE} strokeWidth="1.6" />
      {[-9, -3, 3, 9].map((d) => <circle key={d} cx={x + d} cy="229" r="3" fill="#FFF8EA" stroke={GOLD_EDGE} strokeWidth=".8" />)}
    </g>
  );
}

// The jasmine in her hair
const JASMINE = [[176, 128], [168, 144], [164, 161], [304, 128], [312, 144], [316, 161]];

export function PremaArt({ dressed = false, talking = false, className = "" }) {
  return (
    <svg viewBox="0 0 480 610" className={`overflow-visible ${className} ${dressed ? "is-dressed" : ""} ${talking ? "is-talking" : ""}`} role="img" aria-label={dressed ? "Prema, our peacock, in a rani pink silk saree with a gold border, red lipstick, kohl, a bindi, jhumkas, bangles and jasmine in her hair" : "Prema, our peacock, just as she is"} data-testid="prema" data-dressed={dressed}>
      <defs>
        <linearGradient id="pr-neck" x1="0" y1="0" x2=".4" y2="1"><stop offset="0" stopColor="#2E5BE0" /><stop offset=".6" stopColor="#1E3FB4" /><stop offset="1" stopColor="#127C8C" /></linearGradient>
        <linearGradient id="pd-plume" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3DBE8B" /><stop offset="1" stopColor="#0E7C74" /></linearGradient>
        <linearGradient id="pr-silk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#DB2A72" /><stop offset=".55" stopColor={SILK} /><stop offset="1" stopColor={SILK_DEEP} /></linearGradient>
        <linearGradient id="pr-zari" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#F6D77C" /><stop offset=".5" stopColor={GOLD} /><stop offset="1" stopColor="#F6D77C" /></linearGradient>
        <pattern id="pr-butti" width="26" height="26" patternUnits="userSpaceOnUse"><path d="M7 3Q11 8 7 13Q3 8 7 3ZM20 16Q24 21 20 26Q16 21 20 16Z" fill="#F6D77C" /></pattern>
        <pattern id="pr-temple" width="16" height="12" patternUnits="userSpaceOnUse"><path d="M0 12L8 1L16 12Z" fill={SILK_DEEP} /></pattern>
      </defs>
      <ellipse cx="240" cy="590" rx="150" ry="12" fill="#5A2A12" opacity=".16" />

      <g className="pr-figure">
        <g className="pr-fan">{FEATHERS.map(([a, l]) => <Feather key={`${a}-${l}`} x={240} y={350} angle={a} length={l} />)}</g>
        {/* Her plait, behind the shoulder and down */}
        <On after={0.1}>
          <path d="M284 226C330 258 338 318 322 372C316 394 318 408 326 424" stroke="#1B1420" strokeWidth="25" strokeLinecap="round" fill="none" />
          <path d="M306 258l19-9M320 284l19-3M324 312l18 3M320 340l18 6M313 368l18 7" stroke="#4A3B52" strokeWidth="3" strokeLinecap="round" />
          <path d="M316 420h18l5 24q-14 8-28 0Z" fill="#C22745" stroke={GOLD} strokeWidth="2.4" />
        </On>

        {/* Legs and body */}
        <path d="M212 520V578M212 578l-20 9M212 578l4 12M212 578l20 8M268 520V578M268 578l-20 9M268 578l4 12M268 578l20 8" stroke="#C98A2B" strokeWidth="8" strokeLinecap="round" fill="none" />
        <path d="M206 214C210 250 190 276 168 302C142 334 140 390 150 440C160 500 196 534 240 534C284 534 320 500 330 440C340 390 338 334 312 302C290 276 270 250 274 214Z" fill="url(#pr-neck)" />
        <g className="pr-plain" stroke="#7FE0CF" strokeWidth="4" strokeLinecap="round" fill="none" opacity=".75">
          <path d="M196 356q14 14 28 0M226 356q14 14 28 0M256 356q14 14 28 0M182 390q14 14 28 0M212 390q14 14 28 0M242 390q14 14 28 0M272 390q14 14 28 0M198 424q14 14 28 0M228 424q14 14 28 0M258 424q14 14 28 0M214 458q14 14 28 0M244 458q14 14 28 0" />
        </g>

        {/* The skirt of the saree, its pleats and its zari border */}
        <On kind="pr-fall">
          <path d="M160 392C146 450 128 516 118 572Q240 598 362 572C352 516 334 450 320 392Q240 412 160 392Z" fill="url(#pr-silk)" />
          <path d="M160 392C146 450 128 516 118 572Q240 598 362 572C352 516 334 450 320 392Q240 412 160 392Z" fill="url(#pr-butti)" opacity=".7" />
          <path d="M214 406C206 460 198 520 194 583M232 408C228 462 224 522 222 586M250 408C252 462 254 522 256 586M268 406C274 460 282 520 288 583" stroke={SILK_DEEP} strokeWidth="3.4" fill="none" strokeLinecap="round" opacity=".75" />
          <path d="M125 536Q240 562 355 536L362 572Q240 598 118 572Z" fill="url(#pr-zari)" stroke={GOLD_EDGE} strokeWidth="1.6" />
          <path d="M123 548Q240 574 357 548L360 562Q240 588 120 562Z" fill="url(#pr-temple)" opacity=".9" />
        </On>
        {/* The blouse, with short sleeves over the tops of her wings */}
        <On>
          <path d="M196 288Q240 330 284 288L314 306C334 330 336 360 330 384Q240 402 150 384C144 360 146 330 166 306Z" fill="#0E7F6E" stroke="#0A5C50" strokeWidth="1.6" />
          <path d="M196 288Q240 330 284 288" stroke="url(#pr-zari)" strokeWidth="6" fill="none" />
        </On>

        <Wing />
        <Wing raised />
        <On>
          <path d="M184 298C158 302 138 318 128 338L148 362C160 344 172 334 190 330Z" fill="#0E7F6E" stroke="#0A5C50" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M129 336L149 361" stroke="url(#pr-zari)" strokeWidth="7" strokeLinecap="round" />
          <path d="M296 298C322 298 344 304 362 312L354 342C336 336 316 336 294 332Z" fill="#0E7F6E" stroke="#0A5C50" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M362 312L354 341" stroke="url(#pr-zari)" strokeWidth="7" strokeLinecap="round" />
        </On>

        {/* The pallu: from her waist, across, over her shoulder, and loose at the side */}
        <On kind="pr-drape" after={0.12}>
          <path d="M308 296C346 320 372 380 376 494L322 502C322 420 312 372 286 342Z" fill={SILK_DEEP} />
          <path d="M323 478L376 470L377 498L322 506Z" fill="url(#pr-zari)" stroke={GOLD_EDGE} strokeWidth="1.4" />
          {[330, 341, 352, 363, 373].map((x) => <path key={x} d={`M${x} 503v13`} stroke={GOLD} strokeWidth="3" strokeLinecap="round" />)}
          <path d="M156 396C154 372 160 350 178 340C222 332 254 312 274 286L316 304C306 354 262 396 200 412Q172 410 156 396Z" fill="url(#pr-silk)" />
          <path d="M156 396C154 372 160 350 178 340C222 332 254 312 274 286L316 304C306 354 262 396 200 412Q172 410 156 396Z" fill="url(#pr-butti)" opacity=".7" />
          <path d="M178 340C222 332 254 312 274 286" stroke="url(#pr-zari)" strokeWidth="10" fill="none" strokeLinecap="round" />
          <path d="M200 412C262 396 306 354 316 304" stroke="url(#pr-zari)" strokeWidth="10" fill="none" strokeLinecap="round" />
        </On>
        <On kind="pr-pop" after={0.45}>
          <path d="M156 398Q240 424 324 398" stroke={GOLD} strokeWidth="11" fill="none" strokeLinecap="round" />
          <path d="M156 398Q240 424 324 398" stroke={GOLD_EDGE} strokeWidth="2" strokeDasharray="3 8" fill="none" />
          <circle cx="240" cy="411" r="11" fill={GOLD} stroke={GOLD_EDGE} strokeWidth="2" /><circle cx="240" cy="411" r="5" fill="#C22745" />
        </On>
        <On kind="pr-pop" after={0.95}><Bangles at={[[402, 268, -8], [404, 258, -4], [404, 248, 0]]} /><Bangles at={[[140, 402, 76], [150, 405, 80], [160, 406, 84]]} /></On>

        <g className="pr-head">
          {/* Crest, then head and neck in one line */}
          <g className="pr-crest" stroke="#1B2F8F" strokeWidth="2.6" strokeLinecap="round" fill="#17A398">
            {[[-34, 58], [-18, 45], [0, 40], [18, 45], [34, 58]].map(([dx, y]) => <g key={dx}><path d={`M240 104Q${240 + dx * 0.4} 76 ${240 + dx} ${y}`} fill="none" /><circle cx={240 + dx} cy={y - 5} r="6.4" stroke={GOLD} strokeWidth="2.2" /></g>)}
          </g>
          <path d="M240 88C276 88 300 114 300 148C300 180 284 200 276 218C272 232 276 252 288 276Q240 306 192 276C204 252 208 232 204 218C196 200 180 180 180 148C180 114 204 88 240 88Z" fill="url(#pr-neck)" />

          {/* Hair, parted in the middle, with jasmine along each side */}
          <On after={0.1}>
            <path d="M240 82C194 82 168 114 172 158C174 176 180 190 186 198C186 160 198 124 240 104C282 124 294 160 294 198C300 190 306 176 308 158C312 114 286 82 240 82Z" fill="#1B1420" />
            <path d="M240 84V105" stroke="#C22745" strokeWidth="4" strokeLinecap="round" />
            <path d="M184 134Q196 108 222 96M296 134Q284 108 258 96" stroke="#4A3B52" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          </On>
          <On kind="pr-pop" after={1.15}>
            {JASMINE.map(([x, y]) => <g key={`${x} ${y}`}>{[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx={x} cy={y - 5} rx="3.4" ry="5" fill="#FFFDF4" stroke="#E5DCC0" strokeWidth=".7" transform={`rotate(${a} ${x} ${y})`} />)}<circle cx={x} cy={y} r="2.2" fill="#F2C94C" /></g>)}
          </On>

          {/* Eyes */}
          {[-1, 1].map((s) => (
            <g key={s} transform={`translate(${240 + s * 25} 156)`}>
              <On after={0.6}><path d="M-19-3Q0-29 19-3Q0-15-19-3Z" fill="#E85A9B" opacity=".85" /></On>
              <g className="pr-eye">
                <ellipse rx="16" ry="14.5" fill="#FFFFFF" />
                <circle cx="1" cy="1.5" r="8.6" fill="#14143A" /><circle cx="4.4" cy="-2" r="2.9" fill="#FFFFFF" /><circle cx="-2" cy="5" r="1.4" fill="#FFFFFF" />
              </g>
              <On after={0.6}>
                <g transform={`scale(${s} 1)`}>
                  <path d="M-16-1C-13-16 10-19 17-3L27-11" stroke="#120C18" strokeWidth="4.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                  <path d="M12-11l5-9M5-14.500l2-9M19-6l9-4" stroke="#120C18" strokeWidth="3" strokeLinecap="round" />
                  <path d="M-13 9Q2 19 16 6" stroke="#120C18" strokeWidth="2.4" strokeLinecap="round" fill="none" />
                </g>
              </On>
              <path d={`M${s * -13}-24Q${s * 2}-34 ${s * 18}-23`} stroke="#14143A" strokeWidth="4" strokeLinecap="round" fill="none" />
            </g>
          ))}
          <On after={0.75}><ellipse cx="203" cy="180" rx="12" ry="7.5" fill="#FF6FA5" opacity=".6" /><ellipse cx="277" cy="180" rx="12" ry="7.5" fill="#FF6FA5" opacity=".6" /></On>

          {/* The beak, in two halves so she can talk, and the lipstick on it */}
          <g className="pr-jaw">
            <path d="M225 192Q240 199 255 192Q252 212 240 216Q228 212 225 192Z" fill="#C98A2B" />
            <On after={0.7}><path d="M225 192Q240 199 255 192Q252 212 240 216Q228 212 225 192Z" fill="#A3102F" /></On>
          </g>
          <path d="M220 187Q240 162 260 187Q251 199 240 201Q229 199 220 187Z" fill="#E9B044" />
          <On after={0.7}>
            <path d="M219 187Q229 183 235 186Q240 189 245 186Q251 183 261 187Q251 201 240 203Q229 201 219 187Z" fill="#D3143C" />
            <path d="M227 188.500Q232 187 235 189" stroke="#FFFFFF" strokeOpacity=".8" strokeWidth="2.4" strokeLinecap="round" fill="none" />
          </On>

          {/* Maang tikka, bindi, nose ring, jhumkas */}
          <On kind="pr-pop" after={1.05}>
            <path d="M240 86V113" stroke={GOLD} strokeWidth="3" /><path d="M240 110Q250 119 240 130Q230 119 240 110Z" fill={GOLD} stroke={GOLD_EDGE} strokeWidth="1.4" /><circle cx="240" cy="120" r="3.4" fill="#C22745" />
            <circle cx="240" cy="141" r="5.600" fill="#D3143C" data-testid="bindi" />
          </On>
          <On kind="pr-pop" after={0.85}><Jhumka x={181} /><Jhumka x={299} /><circle cx="228" cy="181" r="6" fill="none" stroke={GOLD} strokeWidth="2.6" /></On>
          <On kind="pr-pop" after={0.5}>
            <path d="M205 240Q240 268 275 240" stroke={GOLD} strokeWidth="7" fill="none" strokeLinecap="round" />
            <path d="M196 266Q240 318 284 266" stroke={GOLD} strokeWidth="5" fill="none" strokeLinecap="round" />
            {[[215, 251], [227, 257], [240, 259], [253, 257], [265, 251]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="3.600" fill="#C22745" />)}
            <path d="M240 288Q252 300 240 316Q228 300 240 288Z" fill={GOLD} stroke={GOLD_EDGE} strokeWidth="1.6" /><circle cx="240" cy="301" r="4.600" fill="#0E7F6E" />
          </On>
        </g>
      </g>

      {/* The sparkle of the twirl */}
      <g className="pr-sparks" fill="#F2C94C">
        {[[70, 230, 1], [410, 150, 1.2], [96, 430, 0.8], [420, 400, 1], [140, 90, 0.8], [350, 70, 0.7]].map(([x, y, s], i) => <path key={x} d="M0-16Q2-2 16 0Q2 2 0 16Q-2 2-16 0Q-2-2 0-16Z" transform={`translate(${x} ${y}) scale(${s})`} style={{ "--i": i }} />)}
      </g>
    </svg>
  );
}

// When each part of it begins, in milliseconds: she asks, twirls, and has the last word
const ACTS = [[1, 250], [2, 2700], [3, 5000]];
const LINES = { 1: "Think I can't wear sarees?", 3: "Think again!" };

export function MeetPrema() {
  const still = useReducedMotion();
  const stage = useRef(null);
  const seen = useInView(stage, { once: true, amount: 0.45 });
  const [act, setAct] = useState(0);
  const [turn, setTurn] = useState(0);
  const on = seen || turn > 0;

  useEffect(() => {
    if (!on) return undefined;
    if (still) {
      setAct(3);
      return undefined;
    }
    setAct(0);
    const timers = ACTS.map(([n, at]) => setTimeout(() => setAct(n), at));
    return () => timers.forEach(clearTimeout);
  }, [on, turn, still]);

  return (
    <section id="prema" className="scroll-mt-36 mx-auto max-w-6xl px-6 py-24 sm:py-28 grid lg:grid-cols-[1fr_1.05fr] items-center gap-12 lg:gap-16" data-testid="meet-prema">
      <div className="text-center lg:text-left">
        <h2 className="text-5xl sm:text-6xl leading-[1.02] text-ao-ink">Meet our brand ambassador, <span className="font-serif-it text-ao-pop">Prema!</span></h2>
        <p className="mx-auto lg:mx-0 mt-6 max-w-[44ch] text-[18px] leading-[1.8] text-ao-ink-2">You'll run into her all over the shop. She minds the door of our privacy policy, serves our terms on a silver tray and brings your notifications by post. Today she has something to show you.</p>
        <button onClick={() => setTurn((n) => n + 1)} className="bq-ghost mt-8" data-testid="prema-again"><RotateCcw className="h-4 w-4" aria-hidden /> {act === 3 ? "Watch her again" : "Watch her get ready"}</button>
      </div>
      <div ref={stage} className="pr-stage relative mx-auto w-full max-w-[500px]" data-testid="prema-stage" data-act={act}>
        <div aria-hidden className="pr-arch absolute inset-0" />
        <div className="relative h-[104px] pt-7 flex justify-center items-start" aria-live="polite">
          <AnimatePresence mode="wait">
            {LINES[act] && (
              <motion.p key={act} initial={still ? false : { opacity: 0, scale: 0.7, y: 14 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.92 }} transition={SPRING} className="pr-bubble" data-testid="prema-says">
                {LINES[act]}
              </motion.p>
            )}
          </AnimatePresence>
        </div>
        <PremaArt dressed={act >= 2} talking={act === 1} className="relative -mt-2 block w-full h-auto px-[6%] pb-3" />
      </div>
    </section>
  );
}
