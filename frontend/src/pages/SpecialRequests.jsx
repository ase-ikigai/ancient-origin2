import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { BoutiqueFooter } from "@/components/site/BoutiqueFooter";
import { BoutiqueHeader } from "@/components/site/BoutiqueHeader";
import { MakersScene } from "@/components/site/MakersScene";
import { MyRequests } from "@/components/site/MyRequests";
import { RequestForm } from "@/components/site/RequestForms";

const FORMS = [
  { k: "item", l: "Find an item", why: "Something sold out, or that you can't find in the shop. Tell us what it is and we'll look for it." },
  { k: "custom", l: "Have it custom made", why: "Your own design, tailored, carved or painted for you. Send sketches and discuss it with us." },
];

// Two ways to ask for what isn't in the shop, and the discussions about what was asked before
export default function SpecialRequests() {
  const [sp] = useSearchParams();
  const on = sp.get("form") === "custom" ? "custom" : "item";
  const [sent, setSent] = useState(0);
  // Come from a piece in the shop, or from a page that sent them here with the item in mind
  const product = (sp.get("product") || "").slice(0, 200);
  return (
    <div className="boutique min-h-screen flex flex-col" data-testid="special-requests">
      <BoutiqueHeader />
      <main className="mx-auto w-full max-w-[1080px] flex-1 px-4 sm:px-8 pt-8 sm:pt-12">
        <h1 className="font-display text-[42px] sm:text-[60px] leading-[1.05] text-ao-ink">Special requests</h1>
        <p className="mt-3 max-w-[60ch] text-[18px] leading-relaxed text-ao-ink-2">Can't find it, or have your own design in mind? Our makers across India can help.</p>
        <MakersScene className="mt-8" />
        <nav aria-label="Kind of request" className="mt-4 grid gap-4 sm:grid-cols-2">
          {FORMS.map(({ k, l, why }) => (
            <Link key={k} to={`/special-requests?form=${k}`} replace aria-current={on === k ? "page" : undefined} className={`rounded-md border-2 p-5 ${on === k ? "border-ao-accent bg-ao-raised" : "border-ao-line bg-ao-sunk hover:border-ao-line-strong"}`} data-testid={`form-${k}`}>
              <span className={`block text-[20px] font-bold ${on === k ? "text-ao-accent" : "text-ao-ink"}`}>{l}</span>
              <span className="mt-1 block text-[17px] leading-relaxed text-ao-ink-2">{why}</span>
            </Link>
          ))}
        </nav>
        <div className="mt-10 max-w-[720px]"><RequestForm key={`${on}|${product}`} custom={on === "custom"} product={product} category={sp.get("category") || ""} onSent={() => setSent((n) => n + 1)} /></div>
        <MyRequests chosen={sp.get("request")} version={sent} />
      </main>
      <BoutiqueFooter />
    </div>
  );
}
