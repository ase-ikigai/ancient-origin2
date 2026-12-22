import { FAR, FAR_SIZE, NEAR, NEAR_SIZE, asBackground as flowerBg, tile } from "@/components/site/blossoms";
import { asBackground, blockPrint, crackle, handTable, mirrorwork, snow, sprinkles, wood } from "@/components/site/looks";
import { diwaliSrc } from "@/components/site/diwali";
import { toySrc } from "@/components/site/toys";

const FROST = "#8DB4C6";

// Each tile is drawn once, when this module loads
const BG = {
  crackle: asBackground(crackle()),
  near: flowerBg(tile(NEAR, NEAR_SIZE)),
  far: flowerBg(tile(FAR, FAR_SIZE)),
  snowFar: asBackground(snow(300, 70, [0.6, 1.4], 1)),
  snowMid: asBackground(snow(420, 40, [1.6, 2.8], 2)),
  snowNear: asBackground(snow(560, 14, [5, 9], 3, "flakes")),
  // The same snow in a pale winter blue, to show against a light sky
  frostFar: asBackground(snow(300, 70, [0.6, 1.4], 1, "dots", FROST)),
  frostMid: asBackground(snow(420, 40, [1.6, 2.8], 2, "dots", FROST)),
  frostNear: asBackground(snow(560, 14, [5, 9], 3, "flakes", FROST)),
  wood: asBackground(wood()),
  sprinkles: asBackground(sprinkles(420, 5, 70)),
  sprinklesFar: asBackground(sprinkles(340, 9, 34)),
  mirrorwork: asBackground(mirrorwork()),
  blockPrint: asBackground(blockPrint()),
  handTable: asBackground(handTable()),
};
const DIWALI = { dark: diwaliSrc(), light: diwaliSrc("dawn") };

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
const fall = (far, mid, near) => [
  { bg: far, size: 300, dur: 34, opacity: 0.55 },
  { bg: mid, size: 420, dur: 26, opacity: 0.75 },
  { bg: near, size: 560, dur: 20, opacity: 0.8 },
];
const SNOW = { dark: fall(BG.snowFar, BG.snowMid, BG.snowNear), light: fall(BG.frostFar, BG.frostMid, BG.frostNear) };

export function Christmas({ shade }) {
  return SNOW[shade].map((l, i) => (
    <Tile key={i} bg={l.bg} className="ao-snow" style={{ opacity: l.opacity, "--fall": `${l.size * 3}px`, "--drift": `${l.size}px`, "--dur": `${l.dur}s` }} testId="art-snow" />
  ));
}

// The Christmas theme's row of snowy firs. It stands in the page itself, not behind it.
export const Trees = ({ className = "" }) => <div aria-hidden className={`ao-trees no-print ${className}`} style={{ "--tile": BG.wood }} data-testid="art-trees" />;

// Diwali night by the river: one picture, kept to the bottom of the screen so the river and the
// lamps always show and the sky fills whatever is above. In light mode it is dawn there.
export function Festive({ shade }) {
  return <img src={DIWALI[shade]} alt="" className="absolute inset-0 h-full w-full object-cover object-bottom" data-testid="art-diwali" />;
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
