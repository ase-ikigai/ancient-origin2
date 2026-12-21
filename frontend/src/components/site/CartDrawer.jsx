import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { QtyStepper } from "@/components/site/QtyStepper";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { img, inr } from "@/lib/api";

export function CartDrawer() {
  const { items, setQty, total, open, setOpen } = useCart();
  const nav = useNavigate();
  const { user } = useAuth();
  const go = (to) => {
    setOpen(false);
    nav(to);
  };
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent className="boutique bg-[#0C1A47] border-l border-[#26407F] text-[#EEF3FC] w-full sm:max-w-md flex flex-col" data-testid="cart-drawer">
        <SheetHeader>
          <SheetTitle className="font-display text-[34px] font-medium text-[#EEF3FC] text-left">Shopping bag</SheetTitle>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto scrollbar-thin mt-4 -mx-1 px-1">
          {items.length === 0 && (
            <div data-testid="cart-empty">
              <p className="text-[16px] text-[#C9D4EE]">Your bag is empty.</p>
              <button onClick={() => go("/store#collection")} className="bq-btn mt-5">Browse the collection</button>
            </div>
          )}
          <ul>
            <AnimatePresence initial={false}>
              {items.map((i) => (
                <motion.li key={i.id} layout initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, height: 0 }} className="border-b border-[#26407F] overflow-hidden" data-testid={`cart-item-${i.id}`}>
                  <div className="flex gap-4 py-4">
                    <img src={img(i.image_url)} alt="" className="h-20 w-20 object-cover rounded-md bg-[#142659]" />
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between gap-2">
                        <p className="font-display text-[20px] leading-tight truncate">{i.name}</p>
                        <button onClick={() => setQty(i.id, 0)} className="text-[#A3B2D6] hover:text-[#EEF3FC]" aria-label={`Remove ${i.name}`} data-testid={`cart-remove-${i.id}`}><X className="h-4 w-4" /></button>
                      </div>
                      <p className="text-[13px] text-[#2CC4A5]">{inr(i.price)}</p>
                      <div className="mt-2" data-testid={`cart-qty-${i.id}`}><QtyStepper small qty={i.qty} setQty={(q) => setQty(i.id, q)} /></div>
                    </div>
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </div>
        {items.length > 0 && (
          <div className="pt-5 space-y-3">
            <div className="flex justify-between items-baseline">
              <span className="text-[15px]">Subtotal</span>
              <span className="text-[20px] font-semibold text-[#2CC4A5] tabular-nums" data-testid="cart-subtotal">{inr(total)}</span>
            </div>
            <button onClick={() => go("/checkout")} className="bq-btn w-full" data-testid="cart-checkout-button">Continue to delivery</button>
              {!user && <p className="text-[12px] text-[#A3B2D6] text-center" data-testid="checkout-login-note">You'll log in or create an account next. Your bag is kept.</p>}
            <button onClick={() => go("/bag")} className="bq-ghost w-full" data-testid="cart-view-bag">Review your bag</button>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
