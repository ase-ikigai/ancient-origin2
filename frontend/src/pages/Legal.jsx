import { BoutiqueHeader } from "@/components/site/BoutiqueHeader";
import { useBrand } from "@/context/BrandContext";
import { ContactLines } from "@/components/site/ContactLines";
import { BoutiqueFooter } from "@/components/site/BoutiqueFooter";
import { PeacockDoor } from "@/components/site/PeacockDoor";
import { Policy } from "@/components/site/Policy";
import { PeacockService } from "@/components/site/PeacockService";
import { PRIVACY, UPDATED } from "@/content/privacy";
import { TERMS, TERMS_UPDATED } from "@/content/terms";
import { EXCHANGE, EXCHANGE_UPDATED } from "@/content/exchange";

const PAGES = {
  terms: { eyebrow: "Terms of service", title: "The terms of our story.", doc: TERMS, updated: TERMS_UPDATED, Peacock: PeacockService },
  privacy: { eyebrow: "Privacy policy", title: "Your details, held with care.", doc: PRIVACY, updated: UPDATED, Peacock: PeacockDoor },
  exchange: { eyebrow: "Exchange policy", title: "If something isn't right.", doc: EXCHANGE, updated: EXCHANGE_UPDATED, Peacock: PeacockService },
  help: { eyebrow: "Need help?", title: "We're here for you.", email: "support@theancientorigins.com" },
};

export default function Legal({ page }) {
  const p = PAGES[page];
  const { brand } = useBrand();
  const reachable = page === "help" && (brand.email || brand.phone || brand.address);
  return (
    <div className="boutique min-h-screen flex flex-col" data-testid={`legal-${page}`}>
      <BoutiqueHeader />
      {p.doc ? (
        <main className="flex-1 relative" data-testid={`${page}-page`}>
          {/* The peacock keeps its place while the words scroll: beside it on a wide screen, behind it on a small one */}
          <p.Peacock className="pointer-events-none fixed z-0 h-auto left-1/2 -translate-x-1/2 top-[176px] w-[min(62vw,290px)] sm:top-[190px] lg:left-auto lg:translate-x-0 lg:right-[max(2.5rem,calc(50vw-640px))] lg:top-[calc(50vh-150px)] lg:w-[340px] xl:w-[380px]" />
          <div className="relative z-10 mx-auto w-full max-w-[1280px] px-3 sm:px-8 lg:px-0 pt-[calc(min(62vw,290px)*1.175+28px)] sm:pt-[380px] lg:pt-14">
            <div className="lg:ml-10 lg:max-w-[min(800px,calc(100vw-480px))] rounded-md border border-ao-line bg-ao-page/[0.84] lg:bg-ao-page px-4 sm:px-10 py-8 sm:py-10">
              <p className="eyebrow">{p.eyebrow}</p>
              <h1 className="font-display text-5xl sm:text-6xl text-ao-ink mt-3 leading-tight">{p.title}</h1>
              <p className="mt-4 mb-8 text-[17px] text-ao-muted">The Ancient Origins. Last updated: {p.updated}</p>
              <Policy doc={p.doc} />
            </div>
          </div>
        </main>
      ) : (
      <section className="flex-1 mx-auto w-full max-w-3xl px-4 sm:px-8 pt-14 sm:pt-20">
        <p className="eyebrow">{p.eyebrow}</p>
        <h1 className="font-display text-5xl sm:text-6xl text-ao-ink mt-4 leading-tight">{p.title}</h1>
        {reachable ? <ContactLines className="text-[18px] text-ao-ink-2 leading-relaxed mt-8" /> : <p className="text-[18px] text-ao-ink-2 leading-relaxed mt-8">Email us at <a href={`mailto:${p.email}`} className="link-gold break-words">{p.email}</a>, or press "Ask us" on any page to chat.</p>}
      </section>
      )}
      <BoutiqueFooter />
    </div>
  );
}
