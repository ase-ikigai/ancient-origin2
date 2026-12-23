import { Fragment } from "react";
import { Link } from "react-router-dom";
import { Photo } from "@/components/site/Photo";
import { Reveal } from "@/components/site/Reveal";
import { useCategories } from "@/context/CategoriesContext";
import { pictureOf } from "@/content/categoryPictures";
import { img } from "@/lib/api";

// The picture a category started with, if it has one. The same name can stand under two headings
export function useStarted() {
  const { byId } = useCategories();
  return (c) => pictureOf(c.name, byId[c.parent_id]?.name);
}

// Its picture, small, beside its name in a menu. One without a picture leaves no gap
export function Thumb({ of, className = "h-10 w-10" }) {
  const started = useStarted();
  const src = of.image_url ? img(of.image_url) : started(of)?.small;
  return src ? <img src={src} alt="" loading="lazy" decoding="async" className={`shrink-0 rounded-[9px] border border-ao-line bg-ao-well object-cover ${className}`} /> : null;
}

// The picture of a category: the one the owner chose, or the one it started with, or a piece on its
// shelf. A kind with none of these borrows its heading's, unless that one has a photographer to name
export function usePictures(pieces) {
  const { subtree, path } = useCategories();
  const started = useStarted();
  return (c) => {
    if (c.image_url) return img(c.image_url);
    const own = started(c);
    if (own) return own.src;
    const ids = subtree(c.id);
    const piece = pieces.find((p) => p.image_url && ids.includes(p.category_id));
    if (piece) return img(piece.image_url);
    const above = path(c.id).slice(0, -1).reverse().map((n) => (n.image_url ? { src: img(n.image_url) } : started(n))).find(Boolean);
    return above && !above.by ? above.src : undefined;
  };
}

// The shape of the windows, which .jh-frame and .jh-view are cut to. Needed once on a page that has any.
export const Jharokha = () => (
  <svg width="0" height="0" className="absolute" aria-hidden>
    <clipPath id="jharokha" clipPathUnits="objectBoundingBox">
      <path d="M0 1V.3C0 .25 .03 .222 .075 .215C.07 .165 .115 .13 .17 .135C.175 .085 .24 .06 .3 .075C.33 .035 .42 .035 .5 0C.58 .035 .67 .035 .7 .075C.76 .06 .825 .085 .83 .135C.885 .13 .93 .165 .925 .215C.97 .222 1 .25 1 .3V1Z" />
    </clipPath>
  </svg>
);

// A name like Handloom/Textiles may go onto a second line after its slash
export const breakable = (name) => name.split("/").map((part, i) => <Fragment key={part}>{i > 0 && <>/<wbr /></>}{part}</Fragment>);

// Who took the photographs in these categories' windows, which their licences ask to be named
export function PhotoCredits({ of }) {
  const started = useStarted();
  const credited = of.map((c) => ({ c, pic: !c.image_url && started(c) })).filter(({ pic }) => pic && pic.by);
  if (!credited.length) return null;
  return (
    <details className="mt-8 text-center text-[15px] text-ao-muted" data-testid="photo-credits">
      <summary className="inline-block cursor-pointer underline underline-offset-4">Photo credits</summary>
      <p className="mx-auto mt-3 max-w-[90ch] leading-relaxed">
        {credited.map(({ c, pic }, i) => (
          <span key={c.id}>{i > 0 && "; "}{c.name}: <a href={pic.from} target="_blank" rel="noreferrer" className="underline underline-offset-2">{pic.by}</a>, <a href={pic.licence.url} target="_blank" rel="noreferrer" className="underline underline-offset-2">{pic.licence.name}</a></span>
        ))}. All cropped to fit.
      </p>
    </details>
  );
}

// The top categories as boxes shaped like a jharokha, a palace window, each looking onto its own craft.
// The owner can add and rename categories: one without a picture shows only its name.
export function CategoryTiles({ pieces }) {
  const { roots } = useCategories();
  const pictureFor = usePictures(pieces);
  if (!roots.length) return null;
  return (
    <section className="mx-auto max-w-[1320px] px-4 pt-14 sm:px-8 sm:pt-20" aria-labelledby="tiles-title" data-testid="category-tiles">
      <Jharokha />
      <Reveal className="text-center">
        <h2 id="tiles-title" className="font-display text-[34px] leading-[1.1] text-ao-ink sm:text-[44px]">Shop by craft</h2>
        <p className="mt-2 text-[18px] text-ao-muted">Choose a window and step inside.</p>
      </Reveal>
      <ul className={`mt-8 grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-7 sm:gap-y-9 ${roots.length > 3 ? "lg:grid-cols-4" : "mx-auto max-w-[960px]"}`}>
        {roots.map((c, i) => {
          const src = pictureFor(c);
          return (
            <li key={c.id}>
              <Reveal i={i % 4}>
                <Link to={`/shop?category=${c.id}`} className="jh-tile block" data-testid={`tile-${c.id}`}>
                  <span className="jh-frame block aspect-[4/5]">
                    <span className="jh-view relative block h-full w-full bg-ao-well">
                      {src && <Photo src={src} alt="" loading="lazy" className="h-full w-full object-cover" />}
                      <span className="jh-name absolute inset-x-0 bottom-[9%] grid min-h-[62px] place-items-center px-3 py-2 text-center text-[17px] font-bold leading-tight text-ao-ink sm:text-[20px]"><span>{breakable(c.name)}</span></span>
                    </span>
                  </span>
                </Link>
              </Reveal>
            </li>
          );
        })}
      </ul>
      <PhotoCredits of={roots} />
    </section>
  );
}
