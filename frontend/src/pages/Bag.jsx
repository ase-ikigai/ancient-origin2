import { Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { BoutiqueHeader } from "@/components/site/BoutiqueHeader";
import { BoutiqueFooter } from "@/components/site/BoutiqueFooter";
import { QtyStepper } from "@/components/site/QtyStepper";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { img, inr } from "@/lib/api";

export default function Bag() {
  const { items, setQty, total } = useCart();
  const nav = useNavigate();
  const { user } = useAuth();

  return (
    <div className="boutique min-h-screen" data-testid="bag-page">
      <BoutiqueHeader />
      <div className="mx-auto max-w-[1520px] px-4 sm:px-8 xl:px-12 pt-10 sm:pt-14">
        <h1 className="font-display text-[40px] sm:text-[52px] leading-none text-ao-ink">Shopping bag</h1>

        {items.length === 0 ? (
          <div className="py-16" data-testid="bag-empty">
            <p className="text-[18px] text-ao-ink-2">Your bag is empty. Pieces you add will wait here until you're ready.</p>
            <div className="flex flex-wrap gap-3 mt-7">
              <Link to="/shop" className="bq-btn">Browse the collection</Link>
              <Link to="/wishlist" className="bq-ghost">Open your wishlist</Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-10 lg:gap-20 mt-8 sm:mt-10 items-start">
            <ul className="border-t border-ao-line">
              <AnimatePresence initial={false}>
                {items.map((i) => (
                  <motion.li
                    key={i.id}
                    layout
                    exit={{ opacity: 0, height: 0, transition: { duration: 0.3 } }}
                    className="border-b border-ao-line overflow-hidden"
                    data-testid={`bag-item-${i.id}`}
                  >
                    <div className="flex gap-4 py-5">
                      <Link to={`/saree/${i.id}`} className="shrink-0"><img src={img(i.image_url)} alt="" className="h-20 w-20 sm:h-24 sm:w-24 object-contain bg-ao-well" /></Link>
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between gap-3">
                          <Link to={`/saree/${i.id}`} className="min-w-0 font-display text-[19px] sm:text-[24px] leading-tight text-ao-ink hover:text-ao-ink line-clamp-2">{i.name}</Link>
                          <button onClick={() => setQty(i.id, 0)} className="-mt-1 h-9 shrink-0 text-[16px] text-ao-muted underline underline-offset-4 hover:text-ao-alert" aria-label={`Remove ${i.name}`} data-testid={`bag-remove-${i.id}`}>Remove</button>
                        </div>
                        <p className="text-[17px] text-ao-accent mt-0.5">{inr(i.price)}</p>
                        <div className="mt-3"><QtyStepper small qty={i.qty} setQty={(q) => setQty(i.id, q)} onRemove={() => setQty(i.id, 0)} name={i.name} /></div>
                      </div>
                    </div>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>

            <aside className="lg:sticky lg:top-36">
              <div className="rounded-md border border-ao-line bg-ao-raised p-5 sm:p-6">
                <h2 className="font-display text-[24px] text-ao-ink">Order summary</h2>
                <ul className="mt-4 space-y-2.5 text-[17px] text-ao-ink-2">
                  {items.map((i) => (
                    <li key={i.id} className="flex justify-between gap-4"><span className="truncate">{i.name} × {i.qty}</span><span className="tabular-nums">{inr(i.price * i.qty)}</span></li>
                  ))}
                </ul>
                <div className="border-t border-ao-line mt-5 pt-5 flex justify-between items-baseline">
                  <span className="text-[18px] text-ao-ink">Subtotal</span>
                  <motion.span key={total} initial={{ opacity: 0.4 }} animate={{ opacity: 1 }} className="text-[20px] font-semibold text-ao-accent tabular-nums" data-testid="bag-subtotal">{inr(total)}</motion.span>
                </div>
              </div>
              <p className="text-[17px] text-ao-muted leading-[1.7] mt-4">Delivery is worked out on the next step, once we know where it's going.</p>
              <button onClick={() => nav("/checkout")} className="bq-btn w-full mt-5" data-testid="bag-checkout-button">Continue to delivery</button>
              {!user && <p className="text-[16px] text-ao-muted text-center mt-3" data-testid="checkout-guest-note">You don't need an account to order.</p>}
              <Link to="/shop" className="bq-ghost w-full mt-3">Continue shopping</Link>
            </aside>
          </div>
        )}
      </div>
      <BoutiqueFooter />
    </div>
  );
}
