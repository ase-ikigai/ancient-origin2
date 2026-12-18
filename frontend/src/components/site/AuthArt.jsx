// Original, hand-built SVG scenes for the sign-in pages. No photos and no outside artwork:
// every shape below is drawn here, so the scenes are ours to use anywhere. Each one is drawn
// at a fixed aspect ratio (see `ratio` in AuthPage's SCENES) and sits in the same sharp,
// alpha-masked frame the photos used, over a matching CSS gradient (`ambient`).

const BRONZE = "#0B0907";

// ---------- Create account: a Bharatanatyam dancer at sunset ----------

// A stepped gopuram silhouette: `x` is its middle, `w` its base width, `h` its height
function Gopuram({ x, base, w, h, tiers = 6 }) {
  const step = h / (tiers + 1);
  const rows = Array.from({ length: tiers }, (_, i) => {
    const half = (w / 2) * (1 - (i / tiers) * 0.55);
    const y = base - (i + 1) * step;
    return (
      <g key={i}>
        <rect x={x - half} y={y} width={half * 2} height={step + 1} />
        {/* a cornice lip and small shrine niches on each tier */}
        <rect x={x - half - 4} y={y} width={half * 2 + 8} height="4" />
        <path d={`M${x - half - 2} ${y} l6 -7 l6 7 M${x + half - 10} ${y} l6 -7 l6 7`} />
      </g>
    );
  });
  const top = base - (tiers + 1) * step;
  const cw = (w / 2) * 0.42;
  return (
    <g fill={BRONZE} stroke={BRONZE} strokeWidth="1">
      {rows}
      {/* barrel-vaulted crown and its kalasha finials */}
      <path d={`M${x - cw} ${top + step + 1} V${top + 10} Q${x} ${top - step * 0.5} ${x + cw} ${top + 10} V${top + step + 1} Z`} />
      {[-0.55, 0, 0.55].map((k) => (
        <path key={k} d={`M${x + cw * k - 3} ${top + 2 - (k === 0 ? 10 : 0)} l3 -16 l3 16 Z`} />
      ))}
    </g>
  );
}

export function DancerSunsetArt() {
  const rays = Array.from({ length: 18 }, (_, i) => -90 + (i - 8.5) * 9);
  const birds = [
    [380, 230, 1],
    [430, 205, 0.8],
    [468, 240, 0.7],
    [1300, 170, 0.9],
    [1345, 150, 0.65],
  ];
  return (
    <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" className="h-full w-full" role="presentation">
      <defs>
        <linearGradient id="ds-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#24101F" />
          <stop offset="0.28" stopColor="#58192C" />
          <stop offset="0.52" stopColor="#9C3328" />
          <stop offset="0.72" stopColor="#D8692A" />
          <stop offset="0.86" stopColor="#F2A541" />
          <stop offset="1" stopColor="#F7BF5E" />
        </linearGradient>
        <radialGradient id="ds-sun" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#FFF8E4" />
          <stop offset="0.55" stopColor="#FFE7A8" />
          <stop offset="0.8" stopColor="#FFC766" />
          <stop offset="1" stopColor="#FFB04A" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="ds-glow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#FFC870" stopOpacity="0.75" />
          <stop offset="0.45" stopColor="#F08A34" stopOpacity="0.32" />
          <stop offset="1" stopColor="#E06A2A" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ds-ray" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#FFE2A0" stopOpacity="0.22" />
          <stop offset="1" stopColor="#FFE2A0" stopOpacity="0" />
        </linearGradient>
        <filter id="ds-soft" x="-20%" y="-50%" width="140%" height="200%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>

      <rect width="1600" height="900" fill="url(#ds-sky)" />

      {/* long, thin evening clouds */}
      <g filter="url(#ds-soft)" fill="#F7B26A">
        <ellipse cx="420" cy="300" rx="380" ry="7" opacity="0.18" />
        <ellipse cx="560" cy="340" rx="260" ry="5" opacity="0.16" />
        <ellipse cx="1260" cy="260" rx="340" ry="6" opacity="0.15" />
        <ellipse cx="1180" cy="430" rx="420" ry="8" opacity="0.2" />
        <ellipse cx="300" cy="500" rx="300" ry="6" opacity="0.18" />
        <ellipse cx="760" cy="180" rx="300" ry="5" fill="#C9576A" opacity="0.2" />
      </g>

      {/* the sun, its halo and faint rays behind the dancer */}
      <circle cx="1000" cy="600" r="420" fill="url(#ds-glow)" />
      <g className="auth-art-pulse" style={{ transformOrigin: "1000px 600px" }}>
        {rays.map((a) => (
          <rect key={a} x="996" y="140" width="8" height="460" fill="url(#ds-ray)" transform={`rotate(${a + 90} 1000 600)`} />
        ))}
      </g>
      <circle cx="1000" cy="600" r="150" fill="url(#ds-sun)" />

      {birds.map(([x, y, s]) => (
        <path key={x} d={`M${x - 14 * s} ${y} q${7 * s} ${-8 * s} ${14 * s} 0 q${7 * s} ${-8 * s} ${14 * s} 0`} fill="none" stroke={BRONZE} strokeWidth={2.4 * s} strokeLinecap="round" opacity="0.7" />
      ))}

      {/* temple towers on the horizon */}
      <Gopuram x={300} base={800} w={150} h={250} />
      <Gopuram x={1430} base={800} w={110} h={170} tiers={5} />
      <g fill={BRONZE}>
        <path d="M150 800 v-46 q24 -30 48 0 v46 Z" />
        <path d="M1260 800 v-38 q20 -26 40 0 v38 Z" />
        <rect x="560" y="752" width="70" height="48" />
        <path d="M552 752 h86 l-10 -14 h-66 Z" />
      </g>

      {/* rocky ground */}
      <path
        d="M0 805 C60 780 120 790 170 800 C230 772 290 786 340 798 C400 770 470 784 520 796 C580 776 640 788 700 800 C760 778 820 786 880 790 L1120 790 C1180 776 1240 790 1300 798 C1360 772 1430 786 1480 796 C1530 780 1570 788 1600 794 V900 H0 Z"
        fill={BRONZE}
      />
      {/* low plinth the dancer stands on */}
      <path d="M900 800 Q1000 770 1100 800 V830 H900 Z" fill={BRONZE} />

      {/* the dancer, in araimandi with one arm raised in alapadma */}
      <g fill={BRONZE} stroke={BRONZE} strokeLinecap="round" strokeLinejoin="round">
        {/* legs: knees turned out, heels together on the plinth */}
        <path d="M984 600 L934 688 L962 776" fill="none" strokeWidth="26" />
        <path d="M1016 600 L1066 688 L1038 776" fill="none" strokeWidth="26" />
        <path d="M962 778 l-30 8" fill="none" strokeWidth="13" />
        <path d="M1038 778 l30 8" fill="none" strokeWidth="13" />
        {/* ankle bells */}
        <path d="M948 760 h28 M1024 760 h28" fill="none" strokeWidth="9" />
        {/* the pleated fan of the costume, opening between the knees */}
        <path d="M984 572 L1016 572 L1062 690 Q1051 705 1041 694 Q1031 709 1021 696 Q1011 711 1000 697 Q989 711 979 696 Q969 709 959 694 Q949 705 938 690 Z" strokeWidth="2" />
        {/* body: shoulders, waist, hips */}
        <path d="M968 462 Q1000 448 1032 462 Q1036 490 1024 512 Q1014 528 1016 548 Q1036 566 1036 606 L964 606 Q964 566 984 548 Q986 528 976 512 Q964 490 968 462 Z" strokeWidth="2" />
        <path d="M994 436 L996 458" fill="none" strokeWidth="16" />
        {/* head in profile, bun with a flower, earring */}
        <path d="M978 414 Q978 390 1000 389 Q1020 390 1020 410 L1027 420 L1019 424 Q1018 440 1002 442 Q980 440 978 414 Z" strokeWidth="1" />
        <circle cx="976" cy="404" r="13" strokeWidth="1" />
        <circle cx="968" cy="394" r="5" strokeWidth="1" />
        <circle cx="1002" cy="440" r="4" strokeWidth="1" />
        {/* raised arm: up and over, hand open like a lotus */}
        <path d="M1024 466 L1056 414" fill="none" strokeWidth="15" />
        <path d="M1056 414 L1040 360" fill="none" strokeWidth="11" />
        <ellipse cx="1038" cy="350" rx="8" ry="10" strokeWidth="1" />
        <path d="M1034 344 l-6 -16 M1038 342 l2 -18 M1042 344 l10 -14 M1045 350 l16 -6" fill="none" strokeWidth="4" />
        {/* outstretched arm, wrist bent back */}
        <path d="M976 468 L926 480" fill="none" strokeWidth="15" />
        <path d="M926 480 L876 468" fill="none" strokeWidth="11" />
        <ellipse cx="868" cy="462" rx="9" ry="8" strokeWidth="1" />
        <path d="M864 456 l-4 -16 M860 460 l-14 -10 M860 465 l-18 -2 M864 470 l-12 10" fill="none" strokeWidth="4" />
      </g>
    </svg>
  );
}

// ---------- Log in: Nataraja, the lord of dance, in his ring of fire ----------

const flames = Array.from({ length: 25 }, (_, i) => -210 + i * 10); // around the top, not the base

export function NatarajaArt() {
  const cx = 500;
  const cy = 470;
  const R = 292;
  return (
    <svg viewBox="0 0 1000 1056" preserveAspectRatio="xMidYMid slice" className="h-full w-full" role="presentation">
      <defs>
        <radialGradient id="nt-room" cx="0.5" cy="0.46" r="0.62">
          <stop offset="0" stopColor="#3A2614" />
          <stop offset="0.45" stopColor="#1C140C" />
          <stop offset="1" stopColor="#0B0907" />
        </radialGradient>
        <radialGradient id="nt-halo" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#E8A858" stopOpacity="0.38" />
          <stop offset="0.6" stopColor="#B4642A" stopOpacity="0.14" />
          <stop offset="1" stopColor="#8B3A18" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="nt-bronze" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F2CF8A" />
          <stop offset="0.35" stopColor="#C99447" />
          <stop offset="0.7" stopColor="#8A5A26" />
          <stop offset="1" stopColor="#4E3013" />
        </linearGradient>
        <linearGradient id="nt-bronze-v" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#E7C07A" />
          <stop offset="0.6" stopColor="#A06C30" />
          <stop offset="1" stopColor="#5A3816" />
        </linearGradient>
        <radialGradient id="nt-lamp" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#FFE8B0" stopOpacity="0.9" />
          <stop offset="0.3" stopColor="#F5A14A" stopOpacity="0.35" />
          <stop offset="1" stopColor="#C8641E" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="nt-stone" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2C241B" />
          <stop offset="1" stopColor="#0F0C09" />
        </linearGradient>
      </defs>

      <rect width="1000" height="1056" fill="url(#nt-room)" />

      {/* sanctum: carved pillars and a gold-lined arch */}
      <g opacity="0.55">
        {[70, 860].map((x) => (
          <g key={x} fill="#18120C" stroke="#3B2C1C" strokeWidth="2">
            <rect x={x} y="250" width="70" height="806" />
            {[330, 470, 610, 750, 890].map((y) => (
              <g key={y}>
                <rect x={x - 6} y={y} width="82" height="16" />
                <path d={`M${x + 12} ${y + 40} h46 v60 h-46 Z`} fill="none" />
                <circle cx={x + 35} cy={y + 70} r="12" fill="none" />
              </g>
            ))}
          </g>
        ))}
      </g>
      <path d="M40 1056 V380 A460 460 0 0 1 960 380 V1056" fill="none" stroke="#C4A574" strokeOpacity="0.35" strokeWidth="2" />
      <path d="M58 1056 V384 A442 442 0 0 1 942 384 V1056" fill="none" stroke="#C4A574" strokeOpacity="0.12" strokeWidth="1" />

      {/* the glow of the fire behind the dance */}
      <circle className="auth-art-pulse" cx={cx} cy={cy} r="420" fill="url(#nt-halo)" style={{ transformOrigin: `${cx}px ${cy}px` }} />

      {/* prabhavali: the ring of flames */}
      <g fill="url(#nt-bronze)">
        {flames.map((a) => (
          <g key={a} transform={`rotate(${a + 90} ${cx} ${cy}) translate(${cx} ${cy - R - 8})`}>
            <path d="M-11 6 C-14 -10 -6 -18 -8 -30 C-2 -24 0 -32 0 -46 C0 -32 2 -24 8 -30 C6 -18 14 -10 11 6 Z" />
          </g>
        ))}
      </g>
      <circle cx={cx} cy={cy} r={R} fill="none" stroke="url(#nt-bronze)" strokeWidth="16" />
      <circle cx={cx} cy={cy} r={R - 18} fill="none" stroke="#A87A3A" strokeOpacity="0.55" strokeWidth="3" />
      <circle cx={cx} cy={cy} r={R + 12} fill="none" stroke="#E2B86E" strokeOpacity="0.35" strokeWidth="2" />

      {/* the dancer */}
      <g stroke="url(#nt-bronze)" fill="none" strokeLinecap="round" strokeLinejoin="round">
        {/* locks of hair flying out to the ring on both sides */}
        {[-1, 1].map((side) =>
          [0, 1, 2, 3].map((k) => {
            const y0 = 318 + k * 12;
            const x1 = cx + side * 90;
            const x2 = cx + side * 170;
            const x3 = cx + side * (R - 12);
            return (
              <path
                key={`${side}${k}`}
                d={`M${cx + side * 22} ${y0} C${x1} ${y0 - 34 + k * 6} ${x2} ${y0 + 30 - k * 4} ${x3} ${y0 - 10 + k * 14}`}
                strokeWidth={4.5 - k * 0.6}
              />
            );
          }),
        )}
        {/* sash streaming out from the waist */}
        <path d="M486 482 C430 470 400 520 340 500 C310 492 280 505 245 520" strokeWidth="5" />
        <path d="M486 492 C440 500 410 540 360 530" strokeWidth="3.5" />

        {/* standing leg, knee bent, on the pedestal */}
        <path d="M492 500 L452 588 L478 690" strokeWidth="24" />
        <path d="M478 690 l-34 8" strokeWidth="12" />
        {/* lifted leg swung across the body */}
        <path d="M510 500 L574 552 L650 566" strokeWidth="22" />
        <path d="M650 566 l30 -10" strokeWidth="11" />

        {/* back arms: drum on the right, flame on the left */}
        <path d="M530 384 L592 360 L606 300" strokeWidth="11" />
        <path d="M470 384 L408 360 L394 300" strokeWidth="11" />
        {/* front right arm raised in blessing */}
        <path d="M528 394 L584 436 L606 394" strokeWidth="12" />
        {/* front left arm swung across, pointing to the lifted foot */}
        <path d="M472 394 L520 446 L590 480" strokeWidth="12" />
        <path d="M590 480 l22 16" strokeWidth="8" />
      </g>

      <g fill="url(#nt-bronze)">
        {/* torso, hips and the short dhoti */}
        <path d="M466 372 Q500 360 534 372 L520 470 Q500 478 480 470 Z" />
        <path d="M476 466 Q500 476 524 466 L534 506 Q500 520 466 506 Z" />
        {/* head with its fan-shaped crown */}
        <ellipse cx={cx} cy="334" rx="24" ry="28" />
        <path d="M472 316 L480 262 L490 288 L500 246 L510 288 L520 262 L528 316 Z" />
        <circle cx={cx} cy="252" r="5" fill="#F2CF8A" />
        {/* palm of blessing, drum and flame */}
        <ellipse cx="610" cy="382" rx="10" ry="16" />
        <path d="M594 276 L618 276 L606 296 Z M594 316 L618 316 L606 296 Z" />
        <path className="auth-art-flicker" d="M394 300 C380 288 388 270 394 250 C400 270 408 288 394 300 Z" fill="#F5B054" style={{ transformOrigin: "394px 300px" }} />
      </g>
      {/* soft highlight down the figure's lit side */}
      <path d="M470 378 Q474 420 484 466" stroke="#FFE3A8" strokeOpacity="0.35" strokeWidth="3" fill="none" strokeLinecap="round" />

      {/* lotus pedestal joining the ring */}
      <g fill="url(#nt-bronze-v)">
        <path d="M300 700 Q500 676 700 700 L680 724 Q500 708 320 724 Z" />
        {Array.from({ length: 11 }, (_, i) => 320 + i * 36).map((x) => (
          <path key={x} d={`M${x} 724 q18 -30 36 0 Z`} />
        ))}
        <path d="M330 724 H670 L640 770 H360 Z" />
        <path d="M380 770 H620 L600 800 H400 Z" />
        <path d="M340 800 H660 V826 H340 Z" />
      </g>

      {/* stone altar, a lit lamp and scattered flowers */}
      <path d="M190 826 H810 L830 1056 H170 Z" fill="url(#nt-stone)" />
      <path d="M190 826 H810" stroke="#5A4630" strokeOpacity="0.6" strokeWidth="2" />
      <circle className="auth-art-flicker" cx="262" cy="790" r="90" fill="url(#nt-lamp)" style={{ transformOrigin: "262px 790px" }} />
      <g fill="url(#nt-bronze-v)">
        <path d="M232 822 Q262 842 292 822 L286 812 Q262 820 238 812 Z" />
        <rect x="258" y="760" width="8" height="54" />
        <ellipse cx="262" cy="760" rx="20" ry="5" />
      </g>
      <path className="auth-art-flicker" d="M262 754 C252 744 256 730 262 716 C268 730 272 744 262 754 Z" fill="#FFD98A" style={{ transformOrigin: "262px 754px" }} />
      {[
        [340, 846, "#E8862E"],
        [372, 852, "#F2C14A"],
        [404, 844, "#C8442E"],
        [600, 848, "#F2C14A"],
        [632, 842, "#E8862E"],
        [664, 852, "#F4E6C8"],
        [700, 846, "#C8442E"],
      ].map(([x, y, c]) => (
        <circle key={x} cx={x} cy={y} r="9" fill={c} opacity="0.85" />
      ))}
    </svg>
  );
}

// The blurred colour wash each scene sits on, so its masked edges dissolve into the page
export const AMBIENT = {
  dancer:
    "radial-gradient(ellipse 60% 55% at 62% 62%, rgba(242,165,65,0.55), transparent 70%), linear-gradient(to bottom, #1E0E1A 0%, #4A1626 38%, #7A2A22 66%, #241208 92%)",
  nataraja:
    "radial-gradient(ellipse 50% 55% at 66% 46%, rgba(200,130,60,0.32), transparent 72%), radial-gradient(ellipse 70% 70% at 60% 60%, #22170D, #0B0907 80%)",
};
