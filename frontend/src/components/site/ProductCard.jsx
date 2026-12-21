import { Link } from "react-router-dom";
import { ShoppingBag } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { HeartButton } from "@/components/site/HeartButton";
import { img, inr, place } from "@/lib/api";

// A square photograph, the town it was woven in, its name and price. Adding to the bag
// sits on the photograph: a full bar on hover or keyboard focus, a small button on touch screens.
export function ProductCard({ p }) {
  const { add } = useCart();
  const onSale = p.sale_price && p.in_stock;
  return (
    <div className="group" data-testid="saree-card">
      <div className="relative overflow-hidden rounded-md bg-[#142659]">
        <Link to={`/saree/${p.id}`} className="block" data-testid={`saree-card-link-${p.id}`}>
          <img src={img(p.image_url)} alt={p.name} loading="lazy" className={`aspect-square w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04] ${p.in_stock ? "" : "grayscale opacity-60"}`} />
        </Link>
        <HeartButton p={p} className="absolute top-2.5 right-2.5 h-8 w-8 bg-[#0C1A47]/70 backdrop-blur hover:bg-[#0C1A47]" />
        <div className="absolute top-2.5 left-2.5 flex gap-1.5 pointer-events-none">
          {!p.in_stock && <Tag cls="bg-[#0C1A47]/85 text-[#A3B2D6]">Out of stock</Tag>}
          {onSale && <Tag cls="bg-[#2B4FD8] text-white">Sale</Tag>}
          {p.is_new && p.in_stock && <Tag cls="bg-[#2CC4A5] text-[#051230]">New</Tag>}
        </div>
        {p.in_stock && (
          <button
            onClick={() => add(p)}
            className="absolute inset-x-2.5 bottom-2.5 h-10 rounded-[5px] bg-[#2CC4A5] text-[#051230] text-sm font-semibold items-center justify-center gap-2 hidden [@media(hover:hover)]:flex translate-y-[calc(100%+12px)] group-hover:translate-y-0 focus-visible:translate-y-0 transition-transform duration-300 ease-out"
            data-testid={`quick-add-${p.id}`}
          >
            <ShoppingBag className="h-4 w-4" strokeWidth={1.7} /> Add to bag
          </button>
        )}
        {p.in_stock && (
          <button onClick={() => add(p)} aria-label={`Add ${p.name} to bag`} className="absolute bottom-2.5 right-2.5 h-9 w-9 rounded-full bg-[#2CC4A5] text-[#051230] grid place-items-center [@media(hover:hover)]:hidden">
            <ShoppingBag className="h-4 w-4" strokeWidth={1.7} />
          </button>
        )}
      </div>
      <Link to={`/saree/${p.id}`} className="block pt-3">
        <p className="bq-place">{place(p) || "Heritage apparel"}</p>
        <p className="font-display text-[19px] sm:text-[21px] leading-snug text-[#EEF3FC] mt-0.5 truncate">{p.name}</p>
        <p className="text-[13px] mt-0.5 text-[#2CC4A5]" data-testid="saree-card-price">
          {inr(onSale ? p.sale_price : p.price)}
          {onSale && <span className="ml-2 text-[#7486B5] line-through">{inr(p.price)}</span>}
        </p>
      </Link>
    </div>
  );
}

function Tag({ cls, children }) {
  return <span className={`text-[11px] font-medium px-2 py-0.5 rounded-sm ${cls}`}>{children}</span>;
}
