import { Link } from "react-router-dom";
import { Logo } from "@/components/site/Logo";

export function BoutiqueFooter() {
  return (
    <footer className="mt-24 border-t border-[#2B4A6B] bg-[#06192C]" data-testid="site-footer">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-8 py-10 flex flex-col md:flex-row md:items-center justify-between gap-8">
        <Logo />
        <nav className="flex flex-wrap gap-x-8 gap-y-3 text-[14px] text-[#D3DCF2]">
          <Link to="/intro" className="hover:text-[#3FA172]" data-testid="footer-story">Watch the story</Link>
          <Link to="/home" className="hover:text-[#3FA172]">Our story</Link>
          <Link to="/wishlist" className="hover:text-[#3FA172]">Wishlist</Link>
          <Link to="/bag" className="hover:text-[#3FA172]">Shopping bag</Link>
          <Link to="/account?mode=login" className="hover:text-[#3FA172]">My account</Link>
        </nav>
      </div>
      <div className="border-t border-[#2B4A6B]/60">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-8 py-5 flex flex-col sm:flex-row justify-between gap-3 text-[13px] text-[#7486B5]">
          <p>© {new Date().getFullYear()} The Ancient Origins. Handwoven across India, delivered worldwide.</p>
          <div className="flex gap-6">
            <Link to="/privacy" className="hover:text-[#EEF3FC]">Privacy</Link>
            <Link to="/terms" className="hover:text-[#EEF3FC]">Terms</Link>
            <Link to="/help" className="hover:text-[#EEF3FC]">Need help?</Link>
            <Link to="/login" className="hover:text-[#EEF3FC]" data-testid="footer-portal-link">Staff portal</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
