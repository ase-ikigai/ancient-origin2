import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { ArrowRight, CreditCard, Minus, Plus, ShieldCheck } from "lucide-react";
import { BoutiqueFooter } from "@/components/site/BoutiqueFooter";
import { BoutiqueHeader } from "@/components/site/BoutiqueHeader";
import { LiveTracker } from "@/components/site/LiveTracker";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { useBrand } from "@/context/BrandContext";
import { api, errMsg, img, inr } from "@/lib/api";

const STEPS = ["Bag", "Delivery", "Payment", "Confirmed"];
const gold = "btn-primary w-full";
const subtle = "w-full text-sm text-ao-muted hover:text-ao-ink";
const Arrow = () => <ArrowRight className="h-5 w-5" strokeWidth={1.6} />;

const loadRzp = () =>
  new Promise((res) => {
    if (window.Razorpay) return res(true);
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => res(true);
    s.onerror = () => res(false);
    document.body.appendChild(s);
  });

function Stepper({ step }) {
  return (
    <ol className="flex items-center justify-center md:justify-start gap-2 sm:gap-4 mb-10" data-testid="checkout-stepper">
      {STEPS.map((s, i) => (
        <li key={s} className="flex items-center gap-2 sm:gap-4">
          <span className={`h-8 w-8 rounded-full grid place-items-center text-sm border ${i <= step ? "bg-ao-btn text-ao-btn-ink border-ao-accent" : "border-ao-line text-ao-faint"}`}>{i + 1}</span>
          <span className={`hidden sm:inline text-[15px] ${i <= step ? "text-ao-ink" : "text-ao-faint"}`}>{s}</span>
          {i < STEPS.length - 1 && <span className="w-6 sm:w-12 h-px bg-ao-line" />}
        </li>
      ))}
    </ol>
  );
}

function BagStep({ next }) {
  const { items, setQty } = useCart();
  if (!items.length) return <p className="font-display text-3xl text-ao-muted" data-testid="checkout-empty">Your bag is empty. <Link to="/store" className="link-gold">Explore the collection</Link></p>;
  return (
    <div className="space-y-4" data-testid="step-bag">
      {items.map((i) => (
        <div key={i.id} className="flex items-center gap-4 border-b border-ao-hilite pb-4">
          <img src={img(i.image_url)} alt="" className="h-20 w-16 object-cover rounded" />
          <div className="flex-1 min-w-0"><p className="font-display text-[24px] truncate">{i.name}</p><p className="text-sm text-ao-muted">{i.origin}</p></div>
          <div className="flex items-center gap-2">
            <button onClick={() => setQty(i.id, i.qty - 1)} className="p-1 border border-ao-accent/30 rounded-full" data-testid={`bag-dec-${i.id}`}><Minus className="h-3 w-3" /></button>
            <span className="w-5 text-center text-sm">{i.qty}</span>
            <button onClick={() => setQty(i.id, i.qty + 1)} className="p-1 border border-ao-accent/30 rounded-full" data-testid={`bag-inc-${i.id}`}><Plus className="h-3 w-3" /></button>
          </div>
        </div>
      ))}
      <button onClick={next} className={gold} data-testid="bag-continue-button">Continue to delivery <Arrow /></button>
    </div>
  );
}

function DeliveryStep({ f, setF, next, back }) {
  const ch = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = (e) => { e.preventDefault(); next(); };
  return (
    <form onSubmit={submit} className="space-y-6" data-testid="checkout-form">
      <div><label htmlFor="c-name" className="field-label">Full name</label><input id="c-name" required minLength={2} placeholder="Enter your full name" autoComplete="name" value={f.name} onChange={ch("name")} className="field" data-testid="checkout-name" /></div>
      <div><label htmlFor="c-phone" className="field-label">Phone number</label><input id="c-phone" required minLength={6} placeholder="+91 98765 43210" autoComplete="tel" value={f.phone} onChange={ch("phone")} className="field" data-testid="checkout-phone" /></div>
      <div><label htmlFor="c-email" className="field-label">Email address <span className="text-ao-muted font-normal">(optional)</span></label><input id="c-email" type="email" placeholder="you@example.com" autoComplete="email" value={f.email} onChange={ch("email")} className="field" data-testid="checkout-email" /></div>
      <div><label htmlFor="c-addr" className="field-label">Delivery address</label><textarea id="c-addr" required minLength={5} placeholder="House, street, city, PIN code" autoComplete="street-address" value={f.address} onChange={ch("address")} className="field" data-testid="checkout-address" /></div>
      <button className={gold} data-testid="delivery-continue-button">Continue to payment <Arrow /></button>
      <button type="button" onClick={back} className={subtle} data-testid="delivery-back-button">Back to bag</button>
    </form>
  );
}

function PaymentStep({ f, done, back }) {
  const { brand } = useBrand();
  const { items, total, clear } = useCart();
  const [cfg, setCfg] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get("/payments/config").then((r) => setCfg(r.data)).catch((e) => {
      toast.error(errMsg(e));
      setCfg({ enabled: false });
    });
  }, []);

  const pay = async () => {
    setBusy(true);
    try {
      const { data } = await api.post("/orders", { ...f, items: items.map((i) => ({ product_id: i.id, qty: i.qty })) });
      if (data.payment !== "razorpay") {
        clear();
        return done(data);
      }
      if (!(await loadRzp())) throw new Error("Could not load Razorpay");
      new window.Razorpay({
        key: data.key_id, amount: data.amount, currency: "INR", order_id: data.razorpay_order_id,
        name: brand.name, description: data.order_number,
        prefill: { name: f.name, email: f.email, contact: f.phone },
        theme: { color: "#1F3FA6" },
        handler: async (r) => {
          try {
            const v = await api.post("/payments/verify", { order_id: data.order_id, ...r });
            clear();
            done(v.data);
          } catch (e) {
            toast.error(errMsg(e));
          }
        },
        modal: { ondismiss: () => setBusy(false) },
      }).open();
    } catch (e) {
      toast.error(errMsg(e));
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5" data-testid="step-payment">
      <div className="rounded border border-ao-line bg-ao-sunk p-5 flex gap-4">
        <CreditCard className="h-6 w-6 text-ao-accent shrink-0" />
        {cfg?.enabled ? (
          <div><p className="font-display text-[24px]">Pay securely with Razorpay</p><p className="text-sm text-ao-muted mt-1">UPI, cards, net banking and wallets.</p></div>
        ) : (
          <div data-testid="payment-pending-setup"><p className="font-display text-[24px]">Pay on confirmation</p><p className="text-sm text-ao-muted mt-1">Online payment (Razorpay) switches on once the store adds its keys. For now, our team will call you to collect payment.</p></div>
        )}
      </div>
      <p className="flex items-center gap-2 text-[13px] text-ao-muted"><ShieldCheck className="h-4 w-4" /> Delivering to {f.name}, {f.phone}</p>
      <button disabled={busy || !cfg} onClick={pay} className={gold} data-testid="pay-button">
        {busy ? "Processing…" : cfg?.enabled ? `Pay ${inr(total)}` : `Place order · ${inr(total)}`} <Arrow />
      </button>
      <button onClick={back} className={subtle} data-testid="payment-back-button">Back to delivery</button>
    </div>
  );
}

function Summary() {
  const { items, total } = useCart();
  return (
    <aside className="md:col-span-2 border border-ao-line bg-ao-raised rounded p-7 h-fit" data-testid="checkout-summary">
      <p className="eyebrow">Order summary</p>
      <div className="mt-5 space-y-3">
        {items.map((i) => (
          <div key={i.id} className="flex justify-between gap-3 text-sm"><span className="truncate">{i.name} × {i.qty}</span><span className="text-ao-accent-soft">{inr(i.price * i.qty)}</span></div>
        ))}
      </div>
      <div className="zari-divider my-6" />
      <div className="flex justify-between font-display text-2xl"><span>Total</span><span className="text-ao-accent-soft" data-testid="checkout-total">{inr(total)}</span></div>
    </aside>
  );
}

export default function Checkout() {
  const [step, setStep] = useState(0);
  const { user } = useAuth();
  const [f, setF] = useState({ name: user?.role === "customer" ? user.name : "", phone: "", email: user?.role === "customer" ? user.email : "", address: "" });
  const [done, setDone] = useState(null);
  const finish = (d) => { setDone(d); setStep(3); };

  return (
    <div className="boutique min-h-screen flex flex-col" data-testid="checkout-page">
      <BoutiqueHeader />
      <div className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-8 pt-12 sm:pt-16">
        <Stepper step={step} />
        {done ? (
          <div className="text-center fade-up" data-testid="order-success">
            <p className="eyebrow">Order placed</p>
            <h1 className="font-display text-5xl sm:text-7xl mt-4">Your story begins.</h1>
            <p className="font-display text-2xl text-ao-muted mt-4">Order number <span className="text-ao-accent-soft not-italic font-display" data-testid="order-number">{done.order_number}</span> · {inr(done.total)}</p>
            <LiveTracker orderNumber={done.order_number} />
            <Link to="/store" className="btn-outline mt-10 min-w-[260px]" data-testid="continue-shopping">Continue shopping</Link>
          </div>
        ) : (
          <div className="grid md:grid-cols-5 gap-12">
            <div className="md:col-span-3">
              <h1 className="font-display text-5xl sm:text-6xl mb-8">{["Your bag.", "Delivery details.", "Payment."][step]}</h1>
              {step === 0 && <BagStep next={() => setStep(1)} />}
              {step === 1 && <DeliveryStep f={f} setF={setF} next={() => setStep(2)} back={() => setStep(0)} />}
              {step === 2 && <PaymentStep f={f} done={finish} back={() => setStep(1)} />}
            </div>
            <Summary />
          </div>
        )}
      </div>
      <BoutiqueFooter />
    </div>
  );
}
