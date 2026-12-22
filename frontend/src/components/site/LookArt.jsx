import { FAR, FAR_SIZE, NEAR, NEAR_SIZE, asBackground as flowerBg, tile } from "@/components/site/blossoms";
import { asBackground, blockPrint, crackle, handTable, mirrorwork, snow, sprinkles } from "@/components/site/looks";
import { diwaliSrc } from "@/components/site/diwali";
import { toySrc } from "@/components/site/toys";

// Each tile is drawn once, when this module loads
const BG = {
  crackle: asBackground(crackle()),
  near: flowerBg(tile(NEAR, NEAR_SIZE)),
  far: flowerBg(tile(FAR, FAR_SIZE)),
  snowFar: asBackground(snow(300, 70, [0.6, 1.4], 1)),
  snowMid: asBackground(snow(420, 40, [1.6, 2.8], 2)),
  snowNear: asBackground(snow(560, 14, [5, 9], 3, "flakes")),
  sprinkles: asBackground(sprinkles(420, 5, 70)),
  sprinklesFar: asBackground(sprinkles(340, 9, 34)),
  mirrorwork: asBackground(mirrorwork()),
  blockPrint: asBackground(blockPrint()),
  handTable: asBackground(handTable()),
};
const DIWALI = diwaliSrc();

const Tile = ({ bg, className = "", style, testId }) => <div className={`ao-tile ${className}`} style={{ "--tile": bg, ...style }} data-testid={testId} />;

// Default: crazing in the glaze, and cobalt flowers painted over it, faint enough that the page
// reads as clean ivory and the pieces stand out
export function Porcelain() {
  return (
    <>
      <Tile bg={BG.crackle} style={{ opacity: 0.09 }} testId="art-crackle" />
      <Tile bg={BG.far} style={{ opacity: 0.04, backgroundPosition: "130px 70px" }} />
      <Tile bg={BG.near} style={{ opacity: 0.05 }} testId="art-flowers" />
    </>
  );
}

// Snow in three depths: fine and slow far away, big six-armed flakes close up. Each layer falls
// three tiles and drifts one tile sideways per loop, so it repeats without a jump.
const SNOW = [
  { bg: BG.snowFar, size: 300, dur: 34, opacity: 0.55 },
  { bg: BG.snowMid, size: 420, dur: 26, opacity: 0.75 },
  { bg: BG.snowNear, size: 560, dur: 20, opacity: 0.8 },
];

// A row of snowy fir trees along the bottom of the screen
export const TREES = [
  [40, 110, 1], [120, 150, 0], [210, 95, 2], [300, 135, 1], [390, 160, 0], [480, 105, 2], [560, 140, 1],
  [650, 120, 0], [740, 165, 1], [830, 100, 2], [910, 145, 0], [1000, 115, 1], [1090, 155, 0], [1170, 105, 2],
];
const GREENS = ["#0F3B22", "#174D2E", "#1E5E37"];

function tree([x, h, shade]) {
  const base = 150;
  const tiers = [0, 1, 2].map((i) => {
    const top = base - h + i * h * 0.26;
    const bottom = top + h * 0.42;
    const hw = h * (0.15 + 0.08 * i);
    return (
      <g key={i}>
        <path d={`M${x} ${top}L${x + hw} ${bottom}Q${x} ${bottom - 7} ${x - hw} ${bottom}Z`} fill={GREENS[shade]} />
        <path d={`M${x - hw * 0.4} ${top + h * 0.17}L${x} ${top}L${x + hw * 0.4} ${top + h * 0.17}Q${x} ${top + h * 0.11} ${x - hw * 0.4} ${top + h * 0.17}Z`} fill="#FFFFFF" opacity=".9" />
      </g>
    );
  });
  return (
    <g key={x}>
      <rect x={x - 4} y={base - h * 0.1} width="8" height={h * 0.12} fill="#3A2416" />
      {tiers}
    </g>
  );
}

export function Christmas() {
  return (
    <>
      {SNOW.map((l, i) => (
        <Tile key={i} bg={l.bg} className="ao-snow" style={{ opacity: l.opacity, "--fall": `${l.size * 3}px`, "--drift": `${l.size}px`, "--dur": `${l.dur}s` }} testId="art-snow" />
      ))}
      <svg className="absolute inset-x-0 bottom-0 w-full h-[56px] sm:h-[88px]" viewBox="0 0 1200 160" preserveAspectRatio="xMidYMax slice" aria-hidden data-testid="art-trees">
        {TREES.map(tree)}
        <path d="M0 146Q300 132 600 146T1200 144V160H0Z" fill="#FFFFFF" opacity=".85" />
      </svg>
    </>
  );
}

// Diwali night by the river: one picture, kept to the bottom of the screen so the river and the
// lamps always show and the sky fills whatever is above
export function Festive() {
  return <img src={DIWALI} alt="" className="absolute inset-0 h-full w-full object-cover object-bottom" data-testid="art-diwali" />;
}

// Sprinkles everywhere, and toys and trinkets floating in from the edges of the screen
export const TOYS_AT = [
  { name: "jhumka", at: "-left-8 sm:-left-6 top-[38vh] w-[100px] sm:w-[150px]", r: -10, delay: 0 },
  { name: "patang", at: "-right-10 sm:-right-6 top-[14vh] w-[110px] sm:w-[160px]", r: 14, delay: -3 },
  { name: "elephant", at: "-right-10 -bottom-4 w-[200px] hidden sm:block", r: -4, delay: -5 },
  { name: "lattu", at: "-left-6 -bottom-6 w-[130px] hidden lg:block", r: 12, delay: -7 },
  { name: "bangles", at: "right-[22vw] -bottom-14 w-[150px] hidden xl:block", r: -8, delay: -2 },
];
export function Fun() {
  return (
    <>
      <Tile bg={BG.sprinklesFar} style={{ opacity: 0.3, backgroundPosition: "90px 40px" }} />
      <Tile bg={BG.sprinkles} style={{ opacity: 0.55 }} testId="art-sprinkles" />
      {TOYS_AT.map((t) => (
        <img key={t.name} src={toySrc(t.name)} alt="" className={`ao-toy absolute ${t.at}`} style={{ "--r": `${t.r}deg`, animationDelay: `${t.delay}s` }} data-testid={`art-toy-${t.name}`} />
      ))}
    </>
  );
}

// Handicrafts: mirrors, embroidered flowers, little patches and dots, scattered lightly on cream
export function Handicrafts() {
  return <Tile bg={BG.mirrorwork} style={{ opacity: 0.5 }} testId="art-mirrorwork" />;
}

// Block Print: rows of hand block-printed butis crossed by kantha stitches, faint on the harda ground
export function BlockPrint() {
  return <Tile bg={BG.blockPrint} style={{ opacity: 0.2 }} testId="art-blockprint" />;
}

// Hand Work: the tools of the trade lying about the table, faint so the pieces stand out
export function HandWork() {
  return <Tile bg={BG.handTable} style={{ opacity: 0.16 }} testId="art-handtable" />;
}

export const ART = { default: Porcelain, christmas: Christmas, festive: Festive, fun: Fun, handicrafts: Handicrafts, blockprint: BlockPrint, handwork: HandWork };
