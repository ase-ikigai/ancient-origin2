import { memo, useCallback, useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion } from "framer-motion";
import { Pause, Play, RotateCcw } from "lucide-react";
import { Feather, Peacock } from "@/components/site/PeacockDoor";
import { END, LINES, lineAt, paint, PETALS, TAIL } from "@/lib/premaFilm";

// "The story of Prema the Peacock": kept in a park and sad, she sees a sign for models, does her very
// best, and is chosen. She is the shop's natural peacock from beginning to end: the owner doesn't want
// her dressed up. The drawing is here, and what moves when is in lib/premaFilm.js.

const GOLD = "#E8B23A", EDGE = "#A8731A", CREAM = "#FFF8EA", INK = "#26304A";
export const PHONE = "2200440057";
const TITLE = "The story of Prema the Peacock";

const many = (n, f) => Array.from({ length: n }, (_, i) => f(i));

const Tree = ({ x, y, s = 1, tone = "#5E9A5B", dark = "#4B8450" }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-13 0C-8 -50 -10 -90 -4 -130H8C10 -90 10 -50 17 0Z" fill="#7A5436" />
    <path d="M0 -330C60 -330 92 -290 90 -250C124 -230 120 -170 84 -152C62 -112 -58 -112 -82 -150C-122 -170 -122 -232 -88 -250C-92 -292 -58 -330 0 -330Z" fill={tone} />
    <path d="M84 -152C62 -112 -58 -112 -82 -150C-40 -140 40 -150 88 -248C120 -228 120 -170 84 -152Z" fill={dark} />
  </g>
);

const rails = (from, to, gap, top, foot) => many(Math.floor((to - from) / gap) + 1, (i) => `M${from + i * gap} ${top}V${foot}M${from + i * gap - 5} ${top}l5 -14 5 14Z`).join("");

function Park() {
  return (
    <g data-m="park">
      <rect x="-20" y="-20" width="1640" height="940" fill="url(#pf-sky)" />
      <g data-m="sun"><circle cx="1010" cy="120" r="230" fill="url(#pf-glow)" /><circle cx="1010" cy="120" r="52" fill="#FFE9A6" /></g>
      <g fill="#FFFFFF" opacity=".85"><path d="M160 170q10 -44 58 -36q22 -40 68 -18q48 -8 52 54Z" /><path d="M1280 130q8 -34 46 -28q18 -32 54 -14q38 -6 42 42Z" /><path d="M690 96q6 -26 34 -21q14 -24 42 -11q30 -5 32 32Z" opacity=".8" /></g>
      <path d="M-20 470Q200 400 460 452T980 430T1620 452V640H-20Z" fill="#A9CBA0" /><path d="M-20 520Q300 460 640 512T1620 500V700H-20Z" fill="#8FBB84" />
      <Tree x={90} y={600} s={1.15} /><Tree x={360} y={575} s={0.9} tone="#74AD68" dark="#5E9A5B" /><Tree x={1060} y={570} s={0.72} tone="#74AD68" dark="#5E9A5B" /><Tree x={1540} y={610} s={1.2} />
      <path d="M-20 590Q500 560 1620 590V920H-20Z" fill="#7DB26B" />
      <path d="M1130 920C1180 780 1150 660 1010 584H1130C1330 660 1400 780 1420 920Z" fill="#E6D3A8" />
      {/* A bench nobody sits on, and a lamp */}
      <g stroke="#5D3E28" strokeLinecap="round"><path d="M1476 668V716M1586 668V716" strokeWidth="9" /><path d="M1462 664H1602M1466 636H1598M1466 612H1598" strokeWidth="13" stroke="#96633C" /></g>
      <path d="M812 580V300M790 580H834" stroke="#3C4759" strokeWidth="10" strokeLinecap="round" /><path d="M790 300H834L826 246H798Z" fill="#FFF3C9" stroke="#3C4759" strokeWidth="7" strokeLinejoin="round" /><path d="M784 246H840L812 222Z" fill="#3C4759" />
      {/* The far side of her pen */}
      <path d={rails(16, 880, 48, 470, 720)} stroke="#4A5568" strokeWidth="7" fill="#4A5568" strokeLinecap="round" /><path d="M-20 500H896M-20 694H896" stroke="#4A5568" strokeWidth="9" />
      <path d="M896 520V730" stroke="#38414F" strokeWidth="16" strokeLinecap="round" /><circle cx="896" cy="508" r="13" fill="#38414F" />
      <path d="M-20 730Q440 706 900 728L966 806H-20Z" fill="#6BA25C" />
      <g fill="#C98A4B">{[[250, 760], [360, 792], [770, 770], [120, 786]].map(([x, y]) => <path key={x} d={`M${x} ${y}q14 -10 28 0q-14 10 -28 0Z`} />)}</g>
      {/* Her water bowl */}
      <path d="M196 742H288L276 772H208Z" fill="#9A6A4A" /><ellipse cx="242" cy="742" rx="46" ry="9" fill="#8FC7DA" stroke="#7E5438" strokeWidth="4" />
      {/* The sign */}
      <path d="M1112 560V716M1412 560V716" stroke="#7A5233" strokeWidth="18" strokeLinecap="round" />
      <path d="M1062 276L1262 214L1462 276Z" fill="#8A5B36" /><rect x="1078" y="272" width="368" height="328" rx="10" fill="#8A5B36" />
      <g data-m="sign">
        <rect x="1100" y="290" width="324" height="292" rx="4" fill={CREAM} /><rect x="1112" y="302" width="300" height="268" rx="2" fill="none" stroke="#B0243C" strokeWidth="3" />
        {[[1108, 298], [1416, 298], [1108, 574], [1416, 574]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="5" fill={GOLD} stroke={EDGE} strokeWidth="1.4" />)}
        <g textAnchor="middle" className="pf-sign"><text x="1262" y="358" fontSize="50" fill="#B0243C">MODELS</text><text x="1262" y="410" fontSize="50" fill="#B0243C">NEEDED</text></g>
        <path d="M1160 430H1236M1288 430H1364" stroke={GOLD} strokeWidth="3" /><circle cx="1262" cy="430" r="9" fill="#17A398" stroke={GOLD} strokeWidth="4" />
        <g textAnchor="middle" className="pf-note" fill={INK}><text x="1262" y="470" fontSize="25">Contact:</text><text x="1262" y="511" fontSize="37" className="pf-number">{PHONE}</text><text x="1262" y="548" fontSize="25">for more info</text></g>
      </g>
    </g>
  );
}

// What stands in front of her: the low rail of the pen, its gate, and a grey day that clears
const ParkFront = () => (
  <g data-m="park-front">
    <path data-m="gate" stroke="#2F3846" strokeWidth="7" strokeLinecap="round" fill="none" />
    <path d={rails(20, 930, 70, 690, 846)} stroke="#2F3846" strokeWidth="8" fill="#2F3846" strokeLinecap="round" /><path d="M-20 716H960M-20 818H960" stroke="#2F3846" strokeWidth="10" />
    <path d="M960 640V852" stroke="#262E3A" strokeWidth="20" strokeLinecap="round" /><circle cx="960" cy="626" r="16" fill="#262E3A" />
    <path data-m="tear" d="M0 -13C9 0 9 11 0 11C-9 11 -9 0 0 -13Z" fill="#9ADCF5" stroke="#4BA6CC" strokeWidth="2" />
    <g data-m="bang" fill="#B0243C" stroke={CREAM} strokeWidth="5" paintOrder="stroke"><path d="M664 176L690 176L684 236H670Z" /><circle cx="677" cy="256" r="10" /></g>
    <rect data-m="grey" x="-20" y="-20" width="1640" height="940" fill="#42506B" />
    {["#D08A3C", "#B5583A", "#C9A24A", "#A9773F"].map((c) => <path key={c} data-leaf="" d="M0 -13C12 -8 13 6 0 15C-13 6 -12 -8 0 -13ZM0 -10V20" fill={c} stroke="#7C4F28" strokeWidth="1.6" />)}
  </g>
);

const Softbox = ({ x, y, flip }) => (
  <g transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 1)`}>
    <path d="M0 40L-24 640M0 40L40 640M0 40V600" stroke="#2A2E3C" strokeWidth="9" strokeLinecap="round" />
    <path d="M-40 -92L96 -62L74 88L-58 46Z" fill="#2A2E3C" /><path d="M96 -62L74 88L104 92L126 -62Z" fill="#FFFBEA" />
    <path d="M126 -70L104 96L560 330L620 -20Z" fill="#FFF6D0" opacity=".2" />
  </g>
);

function Studio() {
  return (
    <g data-m="studio">
      <rect x="-20" y="-20" width="1640" height="940" fill="#7C8AA8" /><path d="M-20 660H1620V920H-20Z" fill="#5F6C89" />
      <g stroke="#6F7D9B" strokeWidth="3">{many(9, (i) => <path key={i} d={`M${40 + i * 190} -20V660`} />)}</g>
      {/* The paper backdrop, rolled down and out over the floor */}
      <path d="M236 60H1010V640Q1016 740 1130 846H96Q230 740 236 640Z" fill="#F7E3C4" /><path d="M236 640Q230 740 96 846H1130Q1016 740 1010 640Q630 690 236 640Z" fill="#EFD3A9" />
      <rect x="206" y="40" width="834" height="28" rx="14" fill="#8B5E3C" />
      <Softbox x={150} y={190} /><Softbox x={1110} y={190} flip />
      {/* The casting board */}
      <g><rect x="1240" y="70" width="290" height="150" rx="10" fill={INK} /><text x="1385" y="130" textAnchor="middle" className="pf-note" fontSize="34" fill="#FFE39A">MODEL</text><text x="1385" y="178" textAnchor="middle" className="pf-note" fontSize="34" fill="#FFE39A">AUDITIONS</text></g>
      <Boss />
    </g>
  );
}

// The boss: a navy suit, a white shirt and a red tie, behind a desk
function Boss() {
  const skin = "#EDBE9A", deep = "#D79F78", suit = "#25355C", seam = "#17223F", hair = "#6A4A34";
  return (
    <>
      <g data-m="boss">
        <path d="M1204 700C1200 560 1222 508 1290 488L1374 488C1444 506 1466 560 1464 700Z" fill={suit} />
        <path d="M1290 484L1334 566L1376 484Z" fill="#FFFFFF" /><path d="M1322 500H1346L1352 520L1346 640L1334 664L1322 640L1316 520Z" fill="#C02A3A" /><path d="M1322 500H1346L1341 522H1327Z" fill="#9C1D2C" />
        <path d="M1286 484L1262 506L1282 540L1270 550L1328 668L1334 600ZM1380 484L1406 506L1386 540L1398 550L1340 668L1334 600Z" fill="#2F4273" stroke={seam} strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M1406 584H1440V572Z" fill="#FFFFFF" />
        {/* Neck, ears, face */}
        <path d="M1308 440H1360V484Q1334 516 1308 484Z" fill={deep} /><circle cx="1272" cy="386" r="16" fill={deep} /><circle cx="1396" cy="386" r="16" fill={deep} />
        <path d="M1274 340Q1276 300 1334 300Q1392 300 1394 340V396Q1392 436 1364 456Q1334 474 1304 456Q1276 436 1274 396Z" fill={skin} />
        <path d="M1270 366C1258 312 1284 272 1340 274C1398 272 1412 318 1398 366C1392 346 1388 334 1372 326C1340 334 1312 330 1296 318C1284 332 1276 346 1270 366Z" fill={hair} /><path d="M1296 318C1306 296 1330 286 1360 288" stroke="#87634A" strokeWidth="4" fill="none" strokeLinecap="round" />
        <g data-m="brows" stroke={hair} strokeWidth="7" strokeLinecap="round"><path d="M1296 362L1320 360M1348 360L1372 362" /></g>
        <g><ellipse cx="1309" cy="380" rx="9" ry="8" fill="#FFFFFF" /><ellipse cx="1359" cy="380" rx="9" ry="8" fill="#FFFFFF" /><circle cx="1306" cy="381" r="5.4" fill="#2B2420" /><circle cx="1356" cy="381" r="5.4" fill="#2B2420" /></g>
        <path d="M1334 384Q1322 408 1332 412H1340" stroke="#BF835C" strokeWidth="4" fill="none" strokeLinecap="round" />
        <path data-m="stern" d="M1316 434H1352" stroke="#8E4B3A" strokeWidth="5" strokeLinecap="round" />
        <g data-m="smile"><path d="M1306 424Q1334 432 1362 424Q1356 452 1334 452Q1312 452 1306 424Z" fill="#7E2A2A" /><path d="M1310 427Q1334 434 1358 427L1355 435Q1334 441 1313 435Z" fill="#FFFFFF" /></g>
        {/* One arm along the desk. The other holds the list of names, then a thumb up */}
        <path d="M1440 540C1482 580 1484 650 1462 694H1376" stroke={suit} strokeWidth="50" strokeLinecap="round" strokeLinejoin="round" fill="none" /><circle cx="1364" cy="694" r="22" fill={skin} />
        <g data-m="clipboard">
          <path d="M1226 548C1184 594 1176 650 1196 690" stroke={suit} strokeWidth="50" strokeLinecap="round" fill="none" />
          <g transform="rotate(-12 1200 640)"><rect x="1146" y="560" width="112" height="146" rx="8" fill="#8A5B36" /><rect x="1156" y="574" width="92" height="124" fill={CREAM} /><path d="M1168 598H1236M1168 620H1236M1168 642H1222M1168 664H1230" stroke="#9AA3B5" strokeWidth="5" /><rect x="1182" y="550" width="40" height="18" rx="5" fill="#B8BECB" /></g><circle cx="1228" cy="690" r="22" fill={skin} />
        </g>
        <g data-m="thumb">
          <path d="M1230 548C1186 590 1148 590 1126 540" stroke={suit} strokeWidth="50" strokeLinecap="round" strokeLinejoin="round" fill="none" /><path d="M1136 562L1122 526" stroke="#FFFFFF" strokeWidth="46" />
          <path d="M1092 462Q1090 450 1104 450H1140Q1154 452 1152 470L1146 510Q1142 522 1128 522H1112Q1098 520 1096 506Z" fill={skin} /><path d="M1110 456C1104 432 1106 410 1118 402C1130 400 1132 414 1130 428L1134 454Z" fill={skin} /><path d="M1094 474H1122M1096 490H1122M1098 505H1120" stroke={deep} strokeWidth="4" strokeLinecap="round" />
        </g>
      </g>
      <g data-m="said"><path d="M850 92H1190Q1224 92 1224 126V196Q1224 230 1190 230H1186L1262 306L1120 230H850Q816 230 816 196V126Q816 92 850 92Z" fill="#FFFFFF" stroke={INK} strokeWidth="6" strokeLinejoin="round" /><text x="1020" y="180" textAnchor="middle" className="pf-note" fontSize="46" fill={INK}>You’re selected!</text></g>
    </>
  );
}

const StudioFront = () => (
  <g data-m="studio-front">
    <path d="M1080 700H1620V738H1080Z" fill="#A87243" /><path d="M1104 738H1620V920H1104Z" fill="#8C5B33" /><path d="M1080 700H1620" stroke="#C99158" strokeWidth="5" />
    <g><path d="M1238 772H1452V832H1238Z" fill={INK} stroke={GOLD} strokeWidth="4" /><text x="1345" y="814" textAnchor="middle" className="pf-note" fontSize="34" fill="#FFE39A">THE BOSS</text></g>
    <path d="M1516 648H1566V688Q1566 702 1552 702H1530Q1516 702 1516 688Z" fill="#FFFFFF" /><path d="M1566 658Q1588 658 1584 676Q1580 688 1564 686" stroke="#FFFFFF" strokeWidth="7" fill="none" />
    {/* The camera, close by */}
    <path d="M76 640L22 910M76 640L150 910M76 640V880" stroke="#1C202C" strokeWidth="13" strokeLinecap="round" />
    <rect x="6" y="540" width="136" height="98" rx="14" fill="#262B3A" /><path d="M44 540L54 518H98L108 540Z" fill="#262B3A" /><rect x="142" y="562" width="44" height="58" rx="8" fill="#3B4256" /><rect x="182" y="556" width="14" height="70" rx="5" fill="#8FB9D6" /><circle cx="36" cy="566" r="8" fill="#E5484D" />
    <g data-m="burst"><circle cx="76" cy="490" r="120" fill="url(#pf-glow)" /><path d="M76 400L90 470L160 490L90 506L76 580L62 506L-10 490L62 470Z" fill="#FFFFFF" /></g>
    <rect data-m="glare" x="-20" y="-20" width="1640" height="940" fill="#FFFFFF" />
  </g>
);

const Lantern = ({ x, y }) => (
  <g transform={`translate(${x} ${y})`}><path d="M0 -200V-44" stroke={EDGE} strokeWidth="4" /><circle r="110" fill="url(#pf-glow)" /><path d="M-22 -34H22L32 0L20 42H-20L-32 0Z" fill="#FFD97A" stroke={EDGE} strokeWidth="5" strokeLinejoin="round" /><path d="M-26 -34Q0 -58 26 -34ZM-14 42H14L0 64Z" fill={EDGE} /><path d="M-10 -30V38M10 -30V38" stroke={EDGE} strokeWidth="3" /></g>
);

const ARCH = "M560 800V430C560 380 580 352 626 346C630 312 664 296 700 302C722 268 766 262 800 232C834 262 878 268 900 302C936 296 970 312 974 346C1020 352 1040 380 1040 430V800Z";

function Shop() {
  return (
    <g data-m="shop">
      <rect x="-20" y="-20" width="1640" height="940" fill="url(#pf-wall)" />
      <g fill="none" stroke="#E8B23A" strokeOpacity=".2" strokeWidth="3">{many(40, (i) => { const x = 60 + (i % 10) * 165, y = 60 + Math.floor(i / 10) * 180; return <path key={i} d={`M${x} ${y - 26}Q${x + 20} ${y} ${x} ${y + 26}Q${x - 20} ${y} ${x} ${y - 26}ZM${x - 26} ${y}Q${x} ${y - 20} ${x + 26} ${y}Q${x} ${y + 20} ${x - 26} ${y}Z`} />; })}</g>
      {/* The doorway, the light behind it, and a shelf of what is inside */}
      <path d={ARCH} fill="none" stroke={EDGE} strokeWidth="52" /><path d={ARCH} fill="none" stroke={GOLD} strokeWidth="38" /><path d={ARCH} fill="none" stroke="#FFE9A8" strokeWidth="5" />
      <clipPath id="pf-door"><path d={ARCH} /></clipPath>
      <g clipPath="url(#pf-door)">
        <rect x="540" y="220" width="520" height="600" fill="url(#pf-room)" />
        <g opacity=".9"><path d="M560 470H700M900 470H1040M560 610H690M910 610H1040" stroke="#A8622A" strokeWidth="12" />
          <path d="M586 464C572 440 584 424 594 418V404H614V418C626 424 636 440 622 464Z" fill="#2E5BA8" /><path d="M642 464V420H684V464Z" fill="#C2185B" /><path d="M642 438H684" stroke={GOLD} strokeWidth="5" />
          <path d="M926 464C914 446 922 430 934 424H954C966 430 974 446 962 464Z" fill="#B07A2C" /><path d="M982 464V408H1000V464ZM1004 464V420H1022V464Z" fill="#0E7F6E" />
          <path d="M580 604V574H670V604ZM590 574V548H660V574Z" fill="#17877A" /><path d="M930 604Q930 566 966 566Q1002 566 1002 604Z" fill="#2E5BA8" /></g>
        <g data-m="door-left"><path d="M560 220H800V810H560Z" fill="#7A3B22" /><path d="M590 420H770V560H590ZM590 590H770V770H590Z" fill="#8F4A2B" stroke={GOLD} strokeWidth="4" /><circle cx="780" cy="580" r="11" fill={GOLD} /></g>
        <g data-m="door-right"><path d="M800 220H1040V810H800Z" fill="#7A3B22" /><path d="M830 420H1010V560H830ZM830 590H1010V770H830Z" fill="#8F4A2B" stroke={GOLD} strokeWidth="4" /><circle cx="820" cy="580" r="11" fill={GOLD} /></g>
      </g>
      {/* Marigolds across the wall */}
      {many(33, (i) => { const x = i * 50, y = 196 + Math.sin(((i % 8) / 8) * Math.PI) * 40; return (x < 520 || x > 1080) && <circle key={i} cx={x} cy={y} r="17" fill={i % 2 ? "#F39A1D" : "#F7C12F"} />; })}
      <Lantern x={250} y={430} /><Lantern x={1350} y={430} />
      <path d="M-20 800H1620V920H-20Z" fill="#5A2418" /><path d="M560 800H1040L1230 920H370Z" fill="#B0243C" /><path d="M590 800L416 920M1010 800L1184 920" stroke={GOLD} strokeWidth="7" />
    </g>
  );
}

const Begins = () => (
  <g data-m="shop-front">
    <g data-m="begins"><rect x="340" y="36" width="920" height="126" rx="63" fill="#7D0F3C" stroke={GOLD} strokeWidth="6" /><text x="800" y="122" textAnchor="middle" className="pf-title" fontSize="68" fill="#FFF1CF">And then the story begins…</text></g>
  </g>
);

const Defs = () => (
  <defs>
    <linearGradient id="pd-neck" x1="0" y1="0" x2=".5" y2="1"><stop offset="0" stopColor="#2E5BE0" /><stop offset=".55" stopColor="#1E3FB4" /><stop offset="1" stopColor="#127C8C" /></linearGradient>
    <linearGradient id="pd-plume" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3DBE8B" /><stop offset="1" stopColor="#0E7C74" /></linearGradient>
    <linearGradient id="pf-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#9CCBE8" /><stop offset=".6" stopColor="#E6F1EE" /></linearGradient>
    <linearGradient id="pf-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#123F55" /><stop offset="1" stopColor="#0B5A5E" /></linearGradient>
    <radialGradient id="pf-room" cx=".5" cy=".5" r=".7"><stop offset="0" stopColor="#FFF3C6" /><stop offset=".6" stopColor="#FBCB70" /><stop offset="1" stopColor="#D98A3A" /></radialGradient>
    <radialGradient id="pf-glow"><stop offset="0" stopColor="#FFF3CF" stopOpacity=".95" /><stop offset=".4" stopColor="#FFE08A" stopOpacity=".4" /><stop offset="1" stopColor="#FFE08A" stopOpacity="0" /></radialGradient>
    <radialGradient id="pf-night" cx=".5" cy=".62" r=".75"><stop offset="0" stopColor="#1C6A74" /><stop offset="1" stopColor="#0B2B45" /></radialGradient>
    <clipPath id="pf-eye"><circle cx="270" cy="212" r="7.4" /></clipPath>
  </defs>
);

const Lid = () => <g clipPath="url(#pf-eye)"><g transform="rotate(16 270 212)"><path data-m="lid" d="M258 202H282V221H258Z" fill="#2347BF" stroke="#14237A" strokeWidth="1.6" /></g></g>;

const Art = memo(function Art() {
  return (
    <>
      <Defs />
      <g data-m="lens">
        <Park /><Studio /><Shop />
        <ellipse data-m="shade" rx="92" ry="13" fill="#1B2A20" opacity=".22" />
        <g data-m="bird"><Peacock feathers={TAIL} face={<Lid />} /></g>
        <ParkFront /><StudioFront /><Begins />
      </g>
      <g data-m="petals">{PETALS.map((p, i) => <path key={i} d="M0 -11C10 -7 10 7 0 12C-10 7 -10 -7 0 -11Z" fill={["#F39A1D", "#F7C12F", "#E0457B", "#FFE39A"][i % 4]} />)}</g>
      <g data-m="title">
        <rect x="-20" y="-20" width="1640" height="940" fill="url(#pf-night)" />
        <g data-m="title-fan" opacity=".5">{TAIL.map(([a, l]) => <Feather key={`${a}-${l}`} x={800} y={700} angle={a} length={l} />)}</g>
        <g data-m="title-words" textAnchor="middle" className="pf-title" fill="#FFF1CF" stroke="#0B2B45" strokeWidth="14" strokeLinejoin="round" paintOrder="stroke"><text x="800" y="370" fontSize="84">The story of</text><text x="800" y="510" fontSize="150" fill="#FFD977">Prema the Peacock</text></g>
      </g>
      <rect data-m="cut" x="-20" y="-20" width="1640" height="940" fill="#0B2B45" />
    </>
  );
});

// The film with its words underneath, and the way to pause it or go to any part. It begins by itself once
// it is seen; for anyone who prefers less motion it waits on its last picture, with the words to read.
export function PremaFilm() {
  const still = Boolean(useReducedMotion());
  const box = useRef(null);
  const film = useRef(null);
  const bar = useRef(null);
  const time = useRef(0);
  const seen = useInView(box, { once: true, amount: 0.45 });
  const [playing, setPlaying] = useState(false);
  const [line, setLine] = useState(0);
  const [over, setOver] = useState(false);

  const go = useCallback((t) => {
    time.current = Math.min(END, Math.max(0, t));
    paint(film.current, time.current);
    bar.current.value = time.current;
    bar.current.style.setProperty("--done", `${(time.current / END) * 100}%`);
    setLine(lineAt(time.current));
    setOver(time.current >= END);
  }, []);

  useEffect(() => go(still ? END : 0), [go, still]);
  useEffect(() => { if (seen && !still) setPlaying(true); }, [seen, still]);

  useEffect(() => {
    if (!playing) return undefined;
    let last = null, next;
    const tick = (now) => {
      // Coming back to the page after a while carries on from where it was
      go(time.current + (last === null ? 0 : Math.min(100, now - last) / 1000));
      last = now;
      if (time.current >= END) return setPlaying(false);
      next = requestAnimationFrame(tick);
      return undefined;
    };
    next = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(next);
  }, [playing, go]);

  const press = () => {
    if (over) go(0);
    setPlaying((p) => !p);
  };
  const [Icon, word] = playing ? [Pause, "Pause"] : over ? [RotateCcw, "Watch it again"] : [Play, "Play"];
  return (
    <figure ref={box} className="pf mx-auto w-full overflow-hidden rounded-[22px] bg-[#0B2B45] text-[#FFF8EA]" data-testid="prema-film">
      <svg ref={film} viewBox="0 0 1600 900" className="block aspect-video h-auto w-full" role="img" aria-label={`${TITLE}: a sad peacock in a park sees a sign for models, shows off her feathers at the audition, and is selected.`}><Art /></svg>
      <figcaption>
        <p className="grid min-h-[72px] place-items-center px-5 pt-3 text-center text-[19px] font-semibold leading-snug sm:text-[23px]" aria-live="polite" data-testid="film-line">{LINES[line][1]}</p>
        <div className="flex items-center gap-3 px-3 pb-3 sm:px-5 sm:pb-4">
          <button type="button" onClick={press} className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#FFE39A] text-[#0B2B45] transition-colors hover:bg-white" aria-label={word} data-testid="film-play"><Icon className="h-5 w-5" aria-hidden /></button>
          <input ref={bar} type="range" min="0" max={END} step="0.1" defaultValue="0" onChange={(e) => go(Number(e.target.value))} className="pf-bar h-11 w-full" aria-label="Where the film is, in seconds" data-testid="film-bar" />
        </div>
        {still && <ol className="space-y-1 px-6 pb-6 text-[17px] leading-relaxed" data-testid="film-words">{LINES.slice(1).map(([, words]) => <li key={words}>{words}</li>)}</ol>}
      </figcaption>
    </figure>
  );
}

// Its place on the story page
export function PremaStory() {
  return (
    <section id="prema" className="scroll-mt-36 mx-auto max-w-[1080px] px-4 py-20 text-center sm:px-6 sm:py-24" data-testid="meet-prema">
      <h2 className="text-balance text-4xl leading-[1.05] text-ao-ink sm:text-6xl">{TITLE}</h2>
      <p className="mx-auto mb-10 mt-5 max-w-[56ch] text-[18px] leading-[1.7] text-ao-ink-2">You’ll run into her all over the shop. She minds the door of our privacy policy, serves our terms on a silver tray and brings your notifications by post. This is how she came to us.</p>
      <PremaFilm />
    </section>
  );
}
