import { BoutiqueHeader } from "@/components/site/BoutiqueHeader";
import { useBrand } from "@/context/BrandContext";
import { ContactLines } from "@/components/site/ContactLines";
import { BoutiqueFooter } from "@/components/site/BoutiqueFooter";

const PAGES = {
  terms: { eyebrow: "Terms of service", title: "The terms of our story.", body: "[placeholder: your terms of service - orders, payments, delivery, returns and exchanges, handwoven irregularities, and governing law.]" },
  privacy: { eyebrow: "Privacy policy", title: "Your details, held with care.", body: "[placeholder: your privacy policy - what you collect (name, email, phone, address, Google profile when used to sign in, chat messages), why, who you share it with (payment and delivery partners, and Anthropic, whose AI answers the chat), how long you keep it, and how customers can ask for it to be deleted.]" },
  help: { eyebrow: "Need help?", title: "We're here for you.", body: "[placeholder: contact email, phone / WhatsApp number and working hours.]" },
};

export default function Legal({ page }) {
  const p = PAGES[page];
  const { brand } = useBrand();
  const reachable = page === "help" && (brand.email || brand.phone || brand.address);
  return (
    <div className="boutique min-h-screen flex flex-col" data-testid={`legal-${page}`}>
      <BoutiqueHeader />
      <section className="flex-1 mx-auto w-full max-w-3xl px-4 sm:px-8 pt-14 sm:pt-20">
        <p className="eyebrow">{p.eyebrow}</p>
        <h1 className="font-display text-5xl sm:text-6xl text-ao-ink mt-4 leading-tight">{p.title}</h1>
        {reachable ? <ContactLines className="text-[17px] text-ao-ink-2 leading-relaxed mt-8" /> : <p className="text-[17px] text-ao-ink-2 leading-relaxed mt-8">{p.body}</p>}
      </section>
      <BoutiqueFooter />
    </div>
  );
}
