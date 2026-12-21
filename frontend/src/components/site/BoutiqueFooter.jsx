import { Link } from "react-router-dom";
import { Logo } from "@/components/site/Logo";

export function BoutiqueFooter() {
  return (
    <footer className="mt-24 border-t border-[#4A3226] bg-[#1C100B]" data-testid="site-footer">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-8 py-10 flex flex-col md:flex-row md:items-center justify-between gap-8">
        <Logo />
        <nav className="flex flex-wrap gap-x-8 gap-y-3 text-[14px] text-[#E6D6C0]">
          <Link to="/intro" className="hover:text-[#E9C48C]" data-testid="footer-story">Watch the story</Link>
          <Link to="/home" className="hover:text-[#E9C48C]">Our story</Link>
          <Link to="/wishlist" className="hover:text-[#E9C48C]">Wishlist</Link>
          <Link to="/bag" className="hover:text-[#E9C48C]">Shopping bag</Link>
          <Link to="/account?mode=login" className="hover:text-[#E9C48C]">My account</Link>
        </nav>
      </div>
      <div className="border-t border-[#4A3226]/60">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-8 py-5 flex flex-col sm:flex-row justify-between gap-3 text-[13px] text-[#8F7A66]">
          <p>© {new Date().getFullYear()} Ancient Origin. Handwoven across India, delivered worldwide.</p>
          <div className="flex gap-6">
            <Link to="/privacy" className="hover:text-[#F3E6D3]">Privacy</Link>
            <Link to="/terms" className="hover:text-[#F3E6D3]">Terms</Link>
            <Link to="/help" className="hover:text-[#F3E6D3]">Need help?</Link>
            <Link to="/login" className="hover:text-[#F3E6D3]" data-testid="footer-portal-link">Staff portal</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
