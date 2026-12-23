import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useReducedMotion } from "framer-motion";
import { Play, RotateCcw, X } from "lucide-react";
import { Dialog, DialogClose, DialogDescription, DialogOverlay, DialogPortal, DialogTitle } from "@/components/ui/dialog";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { HandworkArt } from "@/components/site/HandworkArt";
import { HeroScene } from "@/components/site/HeroScene";
import { JourneyMap } from "@/components/site/JourneyMap";
import { MakersScene } from "@/components/site/MakersScene";
import { Photo } from "@/components/site/Photo";
import { Delivery, PostwomanFace } from "@/components/site/Postwoman";
import { PotteryScene } from "@/components/site/PotteryScene";
import { MeetPrema } from "@/components/site/Prema";
import { SujaniScene } from "@/components/site/SujaniScene";
import { WorkshopScene } from "@/components/site/WorkshopScene";

const scene = "mx-auto h-auto w-full max-w-[820px]";

// Every short story made for the shop, whichever page or theme it belongs to. A story with an address
// (`to`) is told on its own page. The others play in a box over the page; `own` ones bring their own
// heading and their own way to play again. The pictures in public/stories are frames of the stories.
export const STORIES = [
  { k: "chapters", title: "The dance of creation", note: "Three chapters", to: "/intro" },
  { k: "journey", title: "One piece's journey", note: "From the loom to your door", own: true, Tale: () => <JourneyMap className="!py-10" /> },
  { k: "prema", title: "Why a peacock?", note: "Prema tries on a saree", own: true, Tale: () => <div className="[&>section]:!py-10"><MeetPrema /></div> },
  { k: "post", title: "Prema brings the post", note: "Three letters and a red box", Tale: () => <PostwomanFace className="mx-auto h-auto w-full max-w-[420px] rounded-[20px] bg-[#FBE3BD]" /> },
  { k: "pottery", title: "The blue potter", note: "A Jaipur vase, painted and fired", Tale: () => <PotteryScene className={scene} /> },
  { k: "sujani", title: "The sujani jacket", note: "Stitched from patches", Tale: () => <SujaniScene className={scene} /> },
  { k: "workshop", title: "The block printer", note: "A saree, stamp by stamp", Tale: () => <WorkshopScene className={scene} /> },
  { k: "drawer", title: "The jewellery drawer", note: "Jhumkas, bangles and marigolds", Tale: () => <HeroScene className={scene} /> },
  { k: "handwork", title: "Hands at work", note: "Four crafts round one table", Tale: () => <div className="relative mx-auto aspect-[3/2] w-full max-w-[820px] overflow-hidden [&_svg]:!w-[49%]"><HandworkArt /></div> },
  { k: "makers", title: "Three makers", note: "A tailor, a carpenter, a painter", Tale: () => <MakersScene className="mx-auto w-full max-w-[1000px]" /> },
];

const card = "st-card group block w-[168px] sm:w-[190px] text-left";

function Face({ s }) {
  return (
    <>
      <span className="relative block aspect-[16/10] overflow-hidden rounded-[10px] bg-ao-well">
        <Photo src={`/stories/${s.k}.jpg`} alt="" loading="lazy" className="h-full w-full object-cover" />
        <span aria-hidden className="absolute bottom-2 left-2 grid h-8 w-8 place-items-center rounded-full bg-ao-btn text-ao-btn-ink"><Play className="h-4 w-4 fill-current" /></span>
      </span>
      <span className="mt-2.5 block text-[17px] font-bold leading-tight text-ao-ink">{s.title}</span>
      <span className="mt-0.5 block text-[15px] leading-snug text-ao-muted">{s.note}</span>
    </>
  );
}

// The box a story plays in. It grows out of the card that was pressed, and goes back into it.
function Theatre({ s, from }) {
  const [turn, setTurn] = useState(0);
  const { Tale } = s;
  const grow = (el) => {
    if (el) el.style.transformOrigin = `${from.x - el.offsetLeft}px ${from.y - el.offsetTop}px`;
  };
  return (
    <DialogPortal>
      <DialogOverlay className="bg-black/60" />
      <DialogPrimitive.Content ref={grow} className="st-theatre boutique ao-surface fixed inset-0 z-50 m-auto h-fit max-h-[92svh] w-[min(1240px,94vw)] overflow-y-auto rounded-[24px] border border-ao-line text-ao-ink shadow-2xl" data-testid="theatre">
        <DialogClose className="sticky top-3 z-20 float-right mr-3 grid h-11 w-11 place-items-center rounded-full border border-ao-line bg-ao-raised text-ao-ink" aria-label="Close the story" data-testid="theatre-close"><X className="h-5 w-5" /></DialogClose>
        <div className={s.own ? "sr-only" : "px-6 pt-8 sm:px-10"}>
          <DialogTitle className="font-display text-[30px] font-medium leading-tight tracking-normal sm:text-[40px]">{s.title}</DialogTitle>
          <DialogDescription className="mt-1 text-[17px] text-ao-muted">{s.note}</DialogDescription>
        </div>
        <div className={s.own ? "" : "px-4 py-6 sm:px-10"} key={turn}><Tale /></div>
        {!s.own && !from.still && (
          <p className="pb-8 text-center"><button onClick={() => setTurn((n) => n + 1)} className="bq-ghost" data-testid="theatre-again"><RotateCcw className="h-4 w-4" aria-hidden /> Play it again</button></p>
        )}
      </DialogPrimitive.Content>
    </DialogPortal>
  );
}

// A band across the whole page with all of them side by side
export function ShortStories() {
  const still = Boolean(useReducedMotion());
  const [on, setOn] = useState(null); // the story in the box, kept while the box closes
  const [open, setOpen] = useState(false);
  const [posting, setPosting] = useState(false);
  const from = useRef({ x: 0, y: 0 });
  const play = (s) => (e) => {
    // Prema's delivery fills the screen by itself, unless less motion is preferred
    if (s.k === "post" && !still) return setPosting(true);
    const at = e.currentTarget.getBoundingClientRect();
    from.current = { x: at.left + at.width / 2, y: at.top + at.height / 2, still };
    setOn(s);
    return setOpen(true);
  };
  return (
    <section className="st-band mt-20 border-y border-ao-line-strong bg-ao-sunk sm:mt-28" aria-labelledby="stories-title" data-testid="short-stories">
      <div className="mx-auto max-w-[1520px] pt-7 pb-6">
        <h2 id="stories-title" className="px-4 font-display text-[28px] leading-tight text-ao-ink sm:px-8 sm:text-[34px] xl:px-12">Our short stories</h2>
        <ul className="scrollbar-thin mt-4 flex snap-x scroll-px-4 gap-4 overflow-x-auto px-4 pb-3 pt-1 sm:scroll-px-8 sm:gap-5 sm:px-8 xl:scroll-px-12 xl:px-12" data-testid="stories-row">
          {STORIES.map((s) => (
            <li key={s.k} className="shrink-0 snap-start">
              {s.to
                ? <Link to={s.to} className={card} data-testid={`story-${s.k}`}><Face s={s} /></Link>
                : <button type="button" onClick={play(s)} aria-haspopup="dialog" className={card} data-testid={`story-${s.k}`}><Face s={s} /></button>}
            </li>
          ))}
        </ul>
      </div>
      <Dialog open={open} onOpenChange={setOpen}>{on && <Theatre key={on.k} s={on} from={from.current} />}</Dialog>
      {posting && <Delivery onDone={() => setPosting(false)} />}
    </section>
  );
}
