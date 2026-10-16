import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Header } from "@/components/site/Header";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useCart } from "@/context/CartContext";
import { api, errMsg, img, inr } from "@/lib/api";

const field = "bg-[#14110E] border-[#D4AF37]/20 h-11";

export default function Checkout() {
  const { items, total, clear } = useCart();
  const [f, setF] = useState({ name: "", phone: "", email: "", address: "" });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  const ch = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post("/orders", { ...f, items: items.map((i) => ({ product_id: i.id, qty: i.qty })) });
      setDone(data);
      clear();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  if (done)
    return (
      <div className="min-h-screen grid place-items-center px-6 text-center" data-testid="order-success">
        <Header />
        <div className="fade-up">
          <p className="text-[11px] uppercase tracking-[0.5em] text-[#D4AF37]">Order placed</p>
          <h1 className="font-display text-4xl sm:text-5xl mt-4">Your story begins.</h1>
          <p className="font-serif-it text-2xl text-[#A89F91] mt-4">Order number <span className="text-[#F3E5AB] not-italic font-display" data-testid="order-number">{done.order_number}</span></p>
          <p className="text-[#A89F91] mt-4 max-w-md mx-auto">Total {inr(done.total)}. No payment was taken - our team will call you to confirm and arrange payment.</p>
          <Link to="/store" className="btn-glow inline-block mt-10 rounded-full border border-[#D4AF37]/50 px-8 py-3 text-xs uppercase tracking-[0.25em] text-[#F3E5AB] hover:bg-[#D4AF37] hover:text-[#0B0907]" data-testid="continue-shopping">Continue shopping</Link>
        </div>
      </div>
    );

  return (
    <div className="min-h-screen" data-testid="checkout-page">
      <Header />
      <div className="mx-auto max-w-5xl px-6 pt-32 pb-20 grid md:grid-cols-5 gap-12">
        <form onSubmit={submit} className="md:col-span-3 space-y-4" data-testid="checkout-form">
          <h1 className="font-display text-3xl sm:text-4xl">Checkout</h1>
          <p className="text-[#A89F91] text-sm">Guest checkout - no account or online payment needed.</p>
          <Input required placeholder="Full name" value={f.name} onChange={ch("name")} className={field} data-testid="checkout-name" />
          <Input required placeholder="Phone number" value={f.phone} onChange={ch("phone")} className={field} data-testid="checkout-phone" />
          <Input type="email" placeholder="Email (optional)" value={f.email} onChange={ch("email")} className={field} data-testid="checkout-email" />
          <Textarea required placeholder="Delivery address" value={f.address} onChange={ch("address")} className="bg-[#14110E] border-[#D4AF37]/20 min-h-28" data-testid="checkout-address" />
          <button disabled={busy || !items.length} className="btn-glow w-full rounded-full bg-[#D4AF37] py-4 font-semibold uppercase tracking-[0.2em] text-sm text-[#0B0907] hover:bg-[#F3E5AB] disabled:opacity-40" data-testid="place-order-button">
            {busy ? "Placing order…" : "Place order"}
          </button>
        </form>
        <aside className="md:col-span-2 border border-[#D4AF37]/15 bg-[#14110E] rounded-sm p-6 h-fit" data-testid="checkout-summary">
          <p className="font-display tracking-[0.2em] text-[#F3E5AB] text-sm">SUMMARY</p>
          {items.length === 0 && <p className="text-[#A89F91] mt-4 text-sm">Your cart is empty.</p>}
          <div className="mt-5 space-y-4">
            {items.map((i) => (
              <div key={i.id} className="flex gap-3 items-center">
                <img src={img(i.image_url)} alt="" className="h-14 w-12 object-cover rounded" />
                <p className="flex-1 text-sm truncate">{i.name} × {i.qty}</p>
                <p className="text-sm text-[#F3E5AB]">{inr(i.price * i.qty)}</p>
              </div>
            ))}
          </div>
          <div className="zari-divider my-6" />
          <div className="flex justify-between font-display"><span>Total</span><span className="text-[#F3E5AB]" data-testid="checkout-total">{inr(total)}</span></div>
        </aside>
      </div>
    </div>
  );
}
