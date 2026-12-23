import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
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
      <SheetContent className="boutique ao-surface border-l border-ao-line text-ao-ink w-full sm:max-w-md flex flex-col" data-testid="cart-drawer">
        <SheetHeader>
          <SheetTitle className="font-display text-[34px] font-medium text-ao-ink text-left">Shopping bag</SheetTitle>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto scrollbar-thin mt-4 -mx-1 px-1">
          {items.length === 0 && (
            <div data-testid="cart-empty">
              <p className="text-[17px] text-ao-ink-2">Your bag is empty.</p>
              <button onClick={() => go("/shop")} className="bq-btn mt-5">Browse the collection</button>
            </div>
          )}
          <ul>
            <AnimatePresence initial={false}>
              {items.map((i) => (
                <motion.li key={i.id} layout initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, height: 0 }} className="border-b border-ao-line overflow-hidden" data-testid={`cart-item-${i.id}`}>
                  <div className="flex gap-4 py-4">
                    <img src={img(i.image_url)} alt="" className="h-20 w-20 object-contain bg-ao-well" />
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between gap-2">
                        <p className="min-w-0 font-display text-[19px] sm:text-[21px] leading-tight line-clamp-2">{i.name}</p>
                        <button onClick={() => setQty(i.id, 0)} className="-mt-1 h-9 shrink-0 text-[16px] text-ao-muted underline underline-offset-4 hover:text-ao-alert" aria-label={`Remove ${i.name}`} data-testid={`cart-remove-${i.id}`}>Remove</button>
                      </div>
                      <p className="text-[17px] text-ao-accent">{inr(i.price)}</p>
                      <div className="mt-2" data-testid={`cart-qty-${i.id}`}><QtyStepper small qty={i.qty} setQty={(q) => setQty(i.id, q)} onRemove={() => setQty(i.id, 0)} name={i.name} /></div>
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
              <span className="text-[18px]">Subtotal</span>
              <span className="text-[20px] font-semibold text-ao-accent tabular-nums" data-testid="cart-subtotal">{inr(total)}</span>
            </div>
            <button onClick={() => go("/checkout")} className="bq-btn w-full" data-testid="cart-checkout-button">Continue to delivery</button>
            {!user && <p className="text-[16px] text-ao-muted text-center" data-testid="checkout-guest-note">You don't need an account to order.</p>}
            <button onClick={() => go("/bag")} className="bq-ghost w-full" data-testid="cart-view-bag">Review your bag</button>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
