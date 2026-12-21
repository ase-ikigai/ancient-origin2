import { Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";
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
      <div className="mx-auto max-w-[1240px] px-4 sm:px-8 pt-10 sm:pt-14">
        <h1 className="font-display text-[40px] sm:text-[52px] leading-none text-[#EEF3FC]">Shopping bag</h1>

        {items.length === 0 ? (
          <div className="py-16" data-testid="bag-empty">
            <p className="text-[17px] text-[#C9D4EE]">Your bag is empty. Pieces you add will wait here until you're ready.</p>
            <div className="flex flex-wrap gap-3 mt-7">
              <Link to="/store#collection" className="bq-btn">Browse the collection</Link>
              <Link to="/wishlist" className="bq-ghost">Open your wishlist</Link>
            </div>
          </div>
        ) : (
          <div className="grid lg:grid-cols-[1fr_380px] gap-10 lg:gap-20 mt-8 sm:mt-10 items-start">
            <ul className="border-t border-[#2B4A6B]">
              <AnimatePresence initial={false}>
                {items.map((i) => (
                  <motion.li
                    key={i.id}
                    layout
                    exit={{ opacity: 0, height: 0, transition: { duration: 0.3 } }}
                    className="border-b border-[#2B4A6B] overflow-hidden"
                    data-testid={`bag-item-${i.id}`}
                  >
                    <div className="flex gap-4 py-5">
                      <Link to={`/saree/${i.id}`} className="shrink-0"><img src={img(i.image_url)} alt="" className="h-20 w-20 sm:h-24 sm:w-24 rounded-md object-cover bg-[#12304F]" /></Link>
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between gap-3">
                          <Link to={`/saree/${i.id}`} className="font-display text-[20px] sm:text-[22px] leading-tight text-[#EEF3FC] hover:text-white truncate">{i.name}</Link>
                          <button onClick={() => setQty(i.id, 0)} className="h-8 w-8 -mt-1 -mr-1 grid place-items-center rounded-full text-[#A3B2D6] hover:text-[#EEF3FC] hover:bg-white/5" aria-label={`Remove ${i.name}`} data-testid={`bag-remove-${i.id}`}><X className="h-4 w-4" /></button>
                        </div>
                        <p className="text-[13px] text-[#3FA172] mt-0.5">{inr(i.price)}</p>
                        <div className="mt-3"><QtyStepper small qty={i.qty} setQty={(q) => setQty(i.id, q)} /></div>
                      </div>
                    </div>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>

            <aside className="lg:sticky lg:top-36">
              <div className="rounded-md border border-[#2B4A6B] bg-[#0D2A45] p-5 sm:p-6">
                <h2 className="font-display text-[24px] text-[#EEF3FC]">Order summary</h2>
                <ul className="mt-4 space-y-2.5 text-[13px] text-[#C9D4EE]">
                  {items.map((i) => (
                    <li key={i.id} className="flex justify-between gap-4"><span className="truncate">{i.name} × {i.qty}</span><span className="tabular-nums">{inr(i.price * i.qty)}</span></li>
                  ))}
                </ul>
                <div className="border-t border-[#2B4A6B] mt-5 pt-5 flex justify-between items-baseline">
                  <span className="text-[15px] text-[#EEF3FC]">Subtotal</span>
                  <motion.span key={total} initial={{ opacity: 0.4 }} animate={{ opacity: 1 }} className="text-[20px] font-semibold text-[#3FA172] tabular-nums" data-testid="bag-subtotal">{inr(total)}</motion.span>
                </div>
              </div>
              <p className="text-[13px] text-[#A3B2D6] leading-[1.7] mt-4">Delivery is worked out on the next step, once we know where it's going.</p>
              <button onClick={() => nav("/checkout")} className="bq-btn w-full mt-5" data-testid="bag-checkout-button">Continue to delivery</button>
              {!user && <p className="text-[12px] text-[#A3B2D6] text-center" data-testid="checkout-login-note">You'll log in or create an account next. Your bag is kept.</p>}
              <Link to="/store#collection" className="bq-ghost w-full mt-3">Continue shopping</Link>
            </aside>
          </div>
        )}
      </div>
      <BoutiqueFooter />
    </div>
  );
}
