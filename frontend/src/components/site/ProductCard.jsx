import { Link } from "react-router-dom";
import { useCart } from "@/context/CartContext";
import { useBrand } from "@/context/BrandContext";
import { HeartButton } from "@/components/site/HeartButton";
import { NoPhoto, Photo } from "@/components/site/Photo";
import { ShopMark } from "@/components/site/TrialOrReal";
import { useForSale } from "@/context/RealContext";
import { askFor, img, inr, off, place, priceOf, priceText } from "@/lib/api";
import { carry } from "@/lib/motion";

// One outlined card for each item: its photograph edge to edge, its name, where it's from, the
// owner's messages about it ("Plastic free"), its price with what's taken off, and a wide button.
// One whose price isn't settled yet, or that isn't on sale yet, has "Ask for this piece" instead, which opens the request form.
// Given a `categoryPath`, as in the shop, it names its category and links to it.
// It lifts and leans towards the mouse, with light moving over it like glass. Pressing it hands the
// item to its own page, which can then open at once, its photograph growing out of this one.
export function ProductCard({ p, categoryPath = "" }) {
  const { add } = useCart();
  const { brand } = useBrand();
  const priced = Boolean(priceOf(p));
  const buyable = useForSale(p) && priced;
  const onSale = priced && p.sale_price && p.in_stock;
  const own = { to: `/saree/${p.id}`, state: { piece: p }, onClick: (e) => carry(e.currentTarget.closest("article").querySelector("img")) };
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-[18px] border border-ao-line-strong bg-ao-raised " data-glass="lean" data-testid="saree-card">
      <div className="relative">
        <Link {...own} className="block" data-testid={`saree-card-link-${p.id}`}>
          <span className="block overflow-hidden bg-ao-well">{p.image_url ? <Photo src={img(p.image_url)} alt={p.name} loading="lazy" className={`aspect-square w-full object-cover ${p.in_stock ? "" : "grayscale !opacity-60"}`} /> : <NoPhoto />}</span>
        </Link>
        <HeartButton p={p} className="absolute top-2.5 right-2.5 h-9 w-9 bg-ao-page/80 backdrop-blur hover:bg-ao-page" />
        <div className="absolute top-2.5 left-2.5 right-14 flex flex-wrap items-center gap-1.5 pointer-events-none">
          {!p.in_stock && <Tag cls="bg-ao-page text-ao-ink">Sold out</Tag>}
          {p.is_best && <Tag cls="bg-ao-pop-fill text-ao-pop-ink">Best-seller</Tag>}
          {p.is_new && p.in_stock && <Tag cls="bg-ao-btn text-ao-btn-ink">New</Tag>}
        </div>
      </div>
      <div className="flex flex-1 flex-col px-2.5 pt-4 pb-3 sm:px-4 sm:pt-5 sm:pb-4 text-center">
        <Link {...own} className="block">
          <p className="text-[16px] sm:text-[20px] font-bold leading-[1.3] sm:leading-[1.25] text-ao-ink line-clamp-3 sm:line-clamp-2 group-hover:underline underline-offset-4 decoration-1">{p.name}</p>
          {place(p) && <p className="bq-place mt-1">{place(p)}</p>}
        </Link>
        {categoryPath && <Link to={`/shop?category=${p.category_id}`} className="mt-1 text-[14px] text-ao-muted hover:text-ao-ink hover:underline underline-offset-4" data-testid="card-category">{categoryPath}</Link>}
        {p.highlights?.length > 0 && <p className="mt-1 text-[15px] font-semibold leading-snug text-ao-pop line-clamp-2" data-testid="saree-card-highlights">{p.highlights.slice(0, 2).join(" ★ ")}</p>}
        <p className="mt-2 mb-3.5 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1" data-testid="saree-card-price">
          {onSale && <span className="text-[16px] text-ao-faint line-through">{inr(p.price)}</span>}
          <span className={`font-extrabold text-ao-ink ${priced ? "text-[20px] sm:text-[23px]" : "text-[17px] sm:text-[19px]"}`}>{priceText(onSale ? p.sale_price : p.price)}</span>
          {onSale && off(p) > 0 && <Off p={p} />}
        </p>
        <div className="mt-auto">
          <ShopMark p={p} className="mb-3" />
          {brand.shipping_note && <ShippingNote>{brand.shipping_note}</ShippingNote>}
          {!buyable && p.in_stock ? <Link to={askFor(p)} className="grid h-11 sm:h-[52px] w-full place-items-center bg-ao-btn text-ao-btn-ink text-[16px] sm:text-[17px] font-bold hover:bg-ao-btn-hover transition-colors" aria-label={`Ask for ${p.name}`} data-testid={`ask-${p.id}`}>Ask for this piece</Link> : <button onClick={() => add(p)} disabled={!p.in_stock} className="h-11 sm:h-[52px] w-full bg-ao-btn text-ao-btn-ink text-[16px] sm:text-[17px] font-bold hover:bg-ao-btn-hover disabled:bg-ao-well disabled:text-ao-muted transition-colors" aria-label={p.in_stock ? `Add ${p.name} to bag` : undefined} data-testid={`quick-add-${p.id}`}>
            {p.in_stock ? "Add to bag" : "Sold out"}
          </button>}
        </div>
      </div>
    </article>
  );
}

function Tag({ cls, children }) {
  return <span className={`text-[14px] font-semibold px-2.5 py-0.5 rounded-full ${cls}`}>{children}</span>;
}

// What the sale takes off, and the delivery line the owner wrote; the item's own page shows both too
export const Off = ({ p }) => <span className="rounded-[5px] bg-ao-pop-fill px-2 py-0.5 text-[14px] font-bold text-ao-pop-ink whitespace-nowrap" data-testid="percent-off">{off(p)}% off</span>;
export const ShippingNote = ({ children }) => <p className="bg-ao-ink px-2 py-1.5 text-center text-[15px] font-medium leading-snug text-ao-page" data-testid="shipping-note">{children}</p>;
