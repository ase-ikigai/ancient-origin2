import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { ArrowRight, Banknote, CreditCard, Minus, Plus, ShieldCheck } from "lucide-react";
import { BoutiqueFooter } from "@/components/site/BoutiqueFooter";
import { BoutiqueHeader } from "@/components/site/BoutiqueHeader";
import { LiveTracker } from "@/components/site/LiveTracker";
import { PayTo } from "@/components/site/PayTo";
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
          <span className={`hidden sm:inline text-[17px] ${i <= step ? "text-ao-ink" : "text-ao-faint"}`}>{s}</span>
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
          <img src={img(i.image_url)} alt="" className="h-20 w-16 object-contain" />
          <div className="flex-1 min-w-0"><p className="font-display text-[24px] leading-tight">{i.name}</p><p className="text-sm text-ao-muted">{i.origin}</p></div>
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

const LINES = [
  { k: "address_line1", l: "house or flat, and building", hint: "Flat 12, Lotus Apartments", autoComplete: "address-line1", required: true },
  { k: "address_line2", l: "street, area and landmark (optional)", hint: "MG Road, near the post office", autoComplete: "address-line2" },
  { k: "address_line3", l: "city, state and PIN code", hint: "Bengaluru, Karnataka 560001", autoComplete: "address-line3", required: true, minLength: 3 },
];

function DeliveryStep({ f, setF, next, back }) {
  const { user } = useAuth();
  const ch = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = (e) => { e.preventDefault(); next(); };
  return (
    <form onSubmit={submit} className="space-y-6" data-testid="checkout-form">
      {!user && <p className="text-[17px] text-ao-ink-2" data-testid="guest-note">You don't need an account to order. If you have one, <Link to="/account?mode=login&next=/checkout" className="link-gold" data-testid="checkout-login">log in</Link> to keep this order with your others.</p>}
      <div><label htmlFor="c-name" className="field-label">Full name</label><input id="c-name" required minLength={2} placeholder="Enter your full name" autoComplete="name" value={f.name} onChange={ch("name")} className="field" data-testid="checkout-name" /></div>
      <div><label htmlFor="c-phone" className="field-label">Phone number</label><input id="c-phone" required minLength={6} placeholder="+91 98765 43210" autoComplete="tel" value={f.phone} onChange={ch("phone")} className="field" data-testid="checkout-phone" /></div>
      <div><label htmlFor="c-email" className="field-label">Email address</label><input id="c-email" required type="email" placeholder="you@example.com" autoComplete="email" value={f.email} onChange={ch("email")} className="field" aria-describedby="c-email-why" data-testid="checkout-email" /><p id="c-email-why" className="mt-1.5 text-[15px] text-ao-muted">For news of your order.</p></div>
      {LINES.map(({ k, l, hint, ...rest }, i) => (
        <div key={k}>
          <label htmlFor={`c-${k}`} className="field-label">Address line {i + 1}: {l}</label>
          <input id={`c-${k}`} maxLength={150} placeholder={hint} value={f[k]} onChange={ch(k)} className="field" data-testid={`checkout-${k}`} {...rest} />
        </div>
      ))}
      <button className={gold} data-testid="delivery-continue-button">Continue to payment <Arrow /></button>
      <button type="button" onClick={back} className={subtle} data-testid="delivery-back-button">Back to bag</button>
    </form>
  );
}

const HOW = {
  razorpay: ["Pay securely with Razorpay", "UPI, cards, net banking and wallets."],
  bank: ["Pay by bank transfer", "You'll see the account details as soon as you've placed the order."],
  upi: ["Pay by UPI", "You'll get a code to scan as soon as you've placed the order."],
  later: ["Pay on confirmation", "Our team will contact you to collect payment."],
};

// Opens Razorpay for one order; true once it's paid and checked, false if the shopper closes it.
// If the payment can't be checked the money may still have gone, so they're told not to pay twice.
const payOnline = (order, f, name) =>
  new Promise((res) => {
    new window.Razorpay({
      key: order.key_id, amount: order.amount, currency: "INR", order_id: order.razorpay_order_id,
      name, description: order.order_number,
      prefill: { name: f.name, email: f.email, contact: f.phone },
      theme: { color: "#1F3FA6" },
      handler: (r) => api.post("/payments/verify", { order_id: order.order_id, ...r }).then(() => res(true)).catch(() => {
        toast.error(`We couldn't confirm your payment for order ${order.order_number}. Please contact us before paying again.`, { duration: 20000 });
        res(false);
      }),
      modal: { ondismiss: () => res(false) },
    }).open();
  });

// The shopper chooses how to pay: online now (whatever the shop is set up for, usually Razorpay) or
// cash on delivery. A bag with items from several admins still becomes one order for each.
function PaymentStep({ f, done, back }) {
  const { brand } = useBrand();
  const { items, total, remove } = useCart();
  const [parts, setParts] = useState(null);
  const [choice, setChoice] = useState("now");
  const [failed, setFailed] = useState("");
  const [busy, setBusy] = useState(false);
  const bag = items.map((i) => ({ product_id: i.id, qty: i.qty }));

  useEffect(() => {
    api.post("/payments/preview", { items: bag }).then((r) => setParts(r.data)).catch((e) => setFailed(errMsg(e)));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const pay = async () => {
    setBusy(true);
    try {
      if (choice === "now" && parts.some((p) => p.method === "razorpay") && !(await loadRzp())) throw new Error("Could not load Razorpay");
      const { orders, emails } = (await api.post("/orders", { ...f, method: choice === "cod" ? "cod" : "", items: bag })).data;
      // Cash-on-delivery and transfer orders are placed already; then each online payment in turn
      const placed = orders.filter((o) => o.payment !== "razorpay");
      const online = orders.filter((o) => o.payment === "razorpay");
      for (const o of online) {
        if (!(await payOnline(o, f, brand.name))) break;
        placed.push(o);
      }
      if (!placed.length) return setBusy(false);
      // Whatever wasn't paid for stays in the bag
      remove(placed.flatMap((o) => o.product_ids));
      done({ orders: placed, left: orders.length - placed.length, emailTo: emails ? f.email : "" });
    } catch (e) {
      toast.error(errMsg(e));
      setBusy(false);
    }
  };

  const allOnline = parts?.every((p) => p.method === "razorpay");
  const tab = "flex-1 rounded border p-4 text-left transition-colors";
  return (
    <div className="space-y-5" data-testid="step-payment">
      {failed && <p className="text-ao-alert" role="alert" data-testid="payment-failed">{failed}</p>}
      <div className="flex flex-col sm:flex-row gap-3" role="group" aria-label="How would you like to pay?">
        <button type="button" onClick={() => setChoice("now")} aria-pressed={choice === "now"} className={`${tab} ${choice === "now" ? "border-ao-accent bg-ao-sunk" : "border-ao-line"}`} data-testid="choose-now">
          <span className="font-display text-[22px]">Pay online now</span>
          <span className="block text-sm text-ao-muted mt-1">UPI, cards, net banking and wallets.</span>
        </button>
        <button type="button" onClick={() => setChoice("cod")} aria-pressed={choice === "cod"} className={`${tab} ${choice === "cod" ? "border-ao-accent bg-ao-sunk" : "border-ao-line"}`} data-testid="choose-cod">
          <span className="font-display text-[22px]">Cash on delivery</span>
          <span className="block text-sm text-ao-muted mt-1">Pay in cash when your order arrives.</span>
        </button>
      </div>
      {choice === "cod" ? (
        <div className="rounded border border-ao-line bg-ao-sunk p-5 flex gap-4" data-testid="payment-cod">
          <Banknote className="h-6 w-6 text-ao-accent shrink-0" />
          <div className="min-w-0"><p className="font-display text-[24px]">Cash on delivery</p><p className="text-sm text-ao-muted mt-1">Have {inr(total)} ready when your order reaches your door.</p></div>
        </div>
      ) : (
        <>
          {parts?.length > 1 && <p className="text-[17px] text-ao-ink-2" data-testid="payment-split">Your bag has items from {parts.length} sellers, so it becomes {parts.length} orders, each paid separately.</p>}
          {parts?.map((p, i) => (
            <div key={i} className="rounded border border-ao-line bg-ao-sunk p-5 flex gap-4" data-testid={`payment-${p.method}`}>
              <CreditCard className="h-6 w-6 text-ao-accent shrink-0" />
              <div className="min-w-0">
                <p className="font-display text-[24px]">{HOW[p.method][0]}</p>
                <p className="text-sm text-ao-muted mt-1">{HOW[p.method][1]}</p>
                {parts.length > 1 && <p className="text-sm mt-2">{inr(p.total)} for {p.items.join(", ")}</p>}
              </div>
            </div>
          ))}
        </>
      )}
      <p className="flex items-center gap-2 text-[15px] text-ao-muted"><ShieldCheck className="h-4 w-4 shrink-0" /> <span className="min-w-0 break-words" data-testid="delivering-to">Delivering to {[f.name, f.phone, ...LINES.map(({ k }) => f[k].trim())].filter(Boolean).join(", ")}</span></p>
      <button disabled={busy || !parts} onClick={pay} className={gold} data-testid="pay-button">
        {busy ? "Processing…" : choice === "now" && allOnline ? `Pay ${inr(total)}` : `Place order · ${inr(total)}`} <Arrow />
      </button>
      <button onClick={back} className={subtle} data-testid="payment-back-button">Back to delivery</button>
    </div>
  );
}

function Placed({ orders, left, emailTo }) {
  const { user } = useAuth();
  return (
    <div className="text-center fade-up" data-testid="order-success">
      <p className="eyebrow">{orders.length > 1 ? "Orders placed" : "Order placed"}</p>
      <h1 className="font-display text-5xl sm:text-7xl mt-4">Your story begins.</h1>
      {left > 0 && <p className="mt-5 text-[17px] text-ao-alert" role="status" data-testid="order-left">Payment wasn't completed for some items, so they are still in your bag.</p>}
      <p className="mt-5 text-[17px] text-ao-ink-2 break-words" data-testid="order-news">{emailTo ? `We'll email ${emailTo} each time your order moves on.` : user ? "Follow your order in the menu, under Orders." : "Please keep your order number, and quote it if you contact us."}</p>
      {orders.map((o) => (
        <section key={o.order_number} className="mt-8" data-testid={`placed-${o.order_number}`}>
          <p className="font-display text-2xl text-ao-muted">Order number <span className="text-ao-accent-soft" data-testid="order-number">{o.order_number}</span> · {inr(o.total)}</p>
          {o.pay_to && (
            <div className="mx-auto max-w-lg mt-5">
              <PayTo to={o.pay_to} total={o.total} orderNumber={o.order_number} />
              <p className="mt-2 text-[16px] text-ao-muted">{user ? "You'll find this again in the menu, under Orders." : "Keep these details until you've paid."}</p>
            </div>
          )}
          <LiveTracker orderNumber={o.order_number} />
        </section>
      ))}
      <Link to="/store" className="btn-outline mt-10 min-w-[260px]" data-testid="continue-shopping">Continue shopping</Link>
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
          <div key={i.id} className="flex justify-between gap-3 text-sm"><span className="min-w-0">{i.name} × {i.qty}</span><span className="text-ao-accent-soft">{inr(i.price * i.qty)}</span></div>
        ))}
      </div>
      <div className="zari-divider my-6" />
      <div className="flex justify-between font-display text-2xl"><span>Total</span><span className="text-ao-accent-soft" data-testid="checkout-total">{inr(total)}</span></div>
    </aside>
  );
}

export default function Checkout() {
  const { items } = useCart();
  // The bag has just been seen, so this opens on where the order is going
  const [step, setStep] = useState(items.length ? 1 : 0);
  const { user } = useAuth();
  const [f, setF] = useState({ name: user?.role === "customer" ? user.name : "", phone: "", email: user?.role === "customer" ? user.email : "", address_line1: "", address_line2: "", address_line3: "" });
  const [done, setDone] = useState(null);
  const finish = (d) => { setDone(d); setStep(3); };
  // Each step opens at its top, so where to pay is never missed below a scrolled page
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [step]);

  return (
    <div className="boutique min-h-screen flex flex-col" data-testid="checkout-page">
      <BoutiqueHeader />
      <div className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-8 pt-12 sm:pt-16">
        <Stepper step={step} />
        {done ? (
          <Placed {...done} />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-5 gap-12">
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
