import { useNavigate } from "react-router-dom";
import { ArrowRight, Minus, Plus, X } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useCart } from "@/context/CartContext";
import { img, inr } from "@/lib/api";

export function CartDrawer() {
  const { items, setQty, total, open, setOpen } = useCart();
  const nav = useNavigate();
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent className="bg-[#121110] border-l border-[#2A2723] text-[#F2EDE4] w-full sm:max-w-md flex flex-col" data-testid="cart-drawer">
        <SheetHeader>
          <SheetTitle className="font-display text-4xl font-medium text-[#F2EDE4]">Your bag.</SheetTitle>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto scrollbar-thin mt-6 space-y-5">
          {items.length === 0 && <p className="font-display text-2xl text-[#A8A196]" data-testid="cart-empty">Your cart awaits its first story.</p>}
          {items.map((i) => (
            <div key={i.id} className="flex gap-4" data-testid={`cart-item-${i.id}`}>
              <img src={img(i.image_url)} alt={i.name} className="h-24 w-20 object-cover rounded-t-full" />
              <div className="flex-1 min-w-0">
                <p className="font-display text-xl truncate">{i.name}</p>
                <p className="text-sm text-[#A8A196]">{i.origin}</p>
                <div className="flex items-center gap-3 mt-2">
                  <button onClick={() => setQty(i.id, i.qty - 1)} className="p-1 border border-[#C4A574]/30 rounded-full" data-testid={`cart-dec-${i.id}`}><Minus className="h-3 w-3" /></button>
                  <span className="text-sm" data-testid={`cart-qty-${i.id}`}>{i.qty}</span>
                  <button onClick={() => setQty(i.id, i.qty + 1)} className="p-1 border border-[#C4A574]/30 rounded-full" data-testid={`cart-inc-${i.id}`}><Plus className="h-3 w-3" /></button>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm text-[#E8D5AE]">{inr(i.price * i.qty)}</p>
                <button onClick={() => setQty(i.id, 0)} className="mt-2 text-[#6F685E] hover:text-[#C9915F]" data-testid={`cart-remove-${i.id}`}><X className="h-4 w-4" /></button>
              </div>
            </div>
          ))}
        </div>
        {items.length > 0 && (
          <div className="border-t border-[#2A2723] pt-5 space-y-4">
            <div className="flex justify-between font-display text-2xl">
              <span>Subtotal</span>
              <span className="text-[#E8D5AE]" data-testid="cart-subtotal">{inr(total)}</span>
            </div>
            <button
              onClick={() => { setOpen(false); nav("/checkout"); }}
              className="btn-primary w-full"
              data-testid="cart-checkout-button"
            >
              Proceed to checkout <ArrowRight className="h-5 w-5" strokeWidth={1.6} />
            </button>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
