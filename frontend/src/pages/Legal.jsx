import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";

const PAGES = {
  terms: { eyebrow: "Terms of service", title: "The terms of our story.", body: "[placeholder: your terms of service - orders, payments, delivery, returns and exchanges, handwoven irregularities, and governing law.]" },
  privacy: { eyebrow: "Privacy policy", title: "Your details, held with care.", body: "[placeholder: your privacy policy - what you collect (name, email, phone, address, Google profile when used to sign in), why, who you share it with (payment and delivery partners), how long you keep it, and how customers can ask for it to be deleted.]" },
  help: { eyebrow: "Need help?", title: "We're here for you.", body: "[placeholder: contact email, phone / WhatsApp number and working hours.]" },
};

export default function Legal({ page }) {
  const p = PAGES[page];
  return (
    <div className="min-h-screen" data-testid={`legal-${page}`}>
      <Header />
      <section className="mx-auto max-w-3xl px-4 sm:px-8 pt-40 pb-10">
        <p className="eyebrow">{p.eyebrow}</p>
        <h1 className="font-display text-5xl sm:text-6xl text-[#EEF3FC] mt-4 leading-tight">{p.title}</h1>
        <p className="text-[17px] text-[#B5C2E2] leading-relaxed mt-8">{p.body}</p>
      </section>
      <Footer />
    </div>
  );
}
