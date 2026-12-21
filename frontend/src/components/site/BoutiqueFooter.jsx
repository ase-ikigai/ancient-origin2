import { Link } from "react-router-dom";
import { Logo } from "@/components/site/Logo";

export function BoutiqueFooter() {
  return (
    <footer className="mt-24 border-t border-ao-line bg-ao-sunk" data-testid="site-footer">
      <div className="mx-auto max-w-[1520px] px-4 sm:px-8 xl:px-12 py-10 flex flex-col md:flex-row md:items-center justify-between gap-8">
        <Logo />
        <nav className="flex flex-wrap gap-x-8 gap-y-3 text-[16px] text-ao-ink-2">
          <Link to="/intro" className="hover:text-ao-accent" data-testid="footer-story">Watch the story</Link>
          <Link to="/home" className="hover:text-ao-accent">Our story</Link>
          <Link to="/wishlist" className="hover:text-ao-accent">Wishlist</Link>
          <Link to="/bag" className="hover:text-ao-accent">Shopping bag</Link>
          <Link to="/account?mode=login" className="hover:text-ao-accent">My account</Link>
        </nav>
      </div>
      <div className="border-t border-ao-line/60">
        <div className="mx-auto max-w-[1520px] px-4 sm:px-8 xl:px-12 py-5 flex flex-col sm:flex-row justify-between gap-3 text-[15px] text-ao-faint">
          <p>© {new Date().getFullYear()} The Ancient Origins. Handwoven across India, delivered worldwide.</p>
          <div className="flex gap-6">
            <Link to="/privacy" className="hover:text-ao-ink">Privacy</Link>
            <Link to="/terms" className="hover:text-ao-ink">Terms</Link>
            <Link to="/help" className="hover:text-ao-ink">Need help?</Link>
            <Link to="/login" className="hover:text-ao-ink" data-testid="footer-portal-link">Staff portal</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
