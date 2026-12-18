import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useCart } from "@/context/CartContext";
import { img, inr } from "@/lib/api";

export function ProductCard({ p, i = 0 }) {
  const { add } = useCart();
  const onSale = p.sale_price && p.in_stock;
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: i * 0.06 }}
      className="group"
      data-testid="product-card"
    >
      <Link to={`/product/${p.id}`} className="block relative overflow-hidden rounded-t-full bg-[#181614]" data-testid={`product-card-link-${p.id}`}>
        <img src={img(p.image_url)} alt={p.name} className={`aspect-[3/4] w-full object-cover transition-transform duration-[1.2s] group-hover:scale-105 ${p.in_stock ? "" : "grayscale opacity-60"}`} />
        <div className="absolute inset-0 bg-gradient-to-t from-[#100F0D]/70 via-transparent to-transparent" />
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-2">
          {!p.in_stock && <Badge cls="bg-[#100F0D]/80 text-[#A8A196] border-[#A8A196]/40">Out of stock</Badge>}
          {onSale && <Badge cls="bg-[#8B1E1E] text-white border-[#8B1E1E]">Sale</Badge>}
          {p.is_new && p.in_stock && <Badge cls="bg-[#C4A574]/15 text-[#E8D5AE] border-[#C4A574]/50">New</Badge>}
        </div>
      </Link>
      <div className="pt-5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-display text-xl sm:text-2xl leading-tight text-[#F2EDE4] truncate">{p.name}</p>
          <p className="text-sm text-[#A8A196] mt-1">{p.origin || "Heritage apparel"}</p>
        </div>
        <div className="text-right shrink-0">
          {onSale ? (
            <>
              <p className="text-[#E8D5AE] text-[15px]" data-testid="product-card-price">{inr(p.sale_price)}</p>
              <p className="text-xs text-[#6F685E] line-through">{inr(p.price)}</p>
            </>
          ) : (
            <p className="text-[#E8D5AE] text-[15px]" data-testid="product-card-price">{inr(p.price)}</p>
          )}
        </div>
      </div>
      {p.in_stock && (
        <button onClick={() => add(p)} className="btn-outline mt-4 w-full !h-11 !text-[15px]" data-testid={`quick-add-${p.id}`}>
          Add to cart
        </button>
      )}
    </motion.div>
  );
}

function Badge({ cls, children }) {
  return <span className={`text-[10px] uppercase tracking-[0.12em] px-2.5 py-1 rounded-sm border ${cls}`}>{children}</span>;
}
