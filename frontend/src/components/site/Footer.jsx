import { Link } from "react-router-dom";
import { Globe2 } from "lucide-react";
import { Logo } from "@/components/site/Logo";

const col = "text-[15px] text-ao-muted space-y-3";
const a = "block hover:text-ao-ink transition-colors";

export function FooterBar() {
  return (
    <div className="border-t border-ao-hilite" data-testid="footer-bar">
      <div className="mx-auto max-w-[1400px] px-4 sm:px-8 py-7 flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-ao-muted">
        <p>© {new Date().getFullYear()} The Ancient Origins. A legacy, reimagined.</p>
        <p className="flex items-center gap-2.5"><Globe2 className="h-4 w-4 text-ao-accent" strokeWidth={1.5} /> From India, with love. Delivered worldwide.</p>
        <div className="flex items-center gap-8">
          <Link to="/privacy" className="hover:text-ao-ink">Privacy</Link>
          <Link to="/terms" className="hover:text-ao-ink">Terms</Link>
          <Link to="/help" className="hover:text-ao-ink">Need help?</Link>
        </div>
      </div>
    </div>
  );
}

export function Footer() {
  return (
    <footer className="mt-24" data-testid="site-footer">
      <div className="border-t border-ao-hilite">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-8 py-16 grid gap-12 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <Logo />
            <p className="font-display text-2xl text-ao-ink mt-8 max-w-xs leading-snug">Wear a story. Carry a legacy.</p>
          </div>
          <div className={col}>
            <p className="eyebrow mb-5">Shop</p>
            <Link to="/store" className={a}>All sarees</Link>
            <Link to="/store?section=fresh" className={a}>Fresh arrivals</Link>
            <Link to="/store?section=clearance" className={a}>Clearance sale</Link>
            <Link to="/store?section=other" className={a}>Heritage apparel</Link>
          </div>
          <div className={col}>
            <p className="eyebrow mb-5">About</p>
            <a href="/home#about" className={a}>Our story</a>
            <a href="/home#origins" className={a}>The craft</a>
            <Link to="/intro" className={a}>Watch the intro</Link>
          </div>
          <div className={col}>
            <p className="eyebrow mb-5">Contact</p>
            <p>[placeholder: contact email / phone]</p>
            <p>[placeholder: studio address]</p>
            <Link to="/login" className={a} data-testid="footer-portal-link">Admin &amp; weaver portal</Link>
          </div>
        </div>
      </div>
      <FooterBar />
    </footer>
  );
}
