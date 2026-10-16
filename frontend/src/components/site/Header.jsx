import { Link } from "react-router-dom";
import { ShoppingBag } from "lucide-react";
import { useCart } from "@/context/CartContext";

export function Header() {
  const { count, setOpen } = useCart();
  return (
    <header className="fixed top-4 inset-x-0 z-50 px-4" data-testid="site-header">
      <nav className="mx-auto max-w-6xl flex items-center justify-between rounded-full border border-[#D4AF37]/20 bg-[#14110E]/70 backdrop-blur-xl px-5 py-2.5">
        <Link to="/" className="font-display text-sm sm:text-base tracking-[0.3em] text-[#F3E5AB]" data-testid="nav-logo">
          ANCIENT ORIGIN
        </Link>
        <div className="flex items-center gap-5 sm:gap-8 text-[11px] sm:text-xs uppercase tracking-[0.2em] text-[#A89F91]">
          <Link to="/store" className="hover:text-[#F3E5AB] transition-colors" data-testid="nav-store">Store</Link>
          <a href="/#origins" className="hidden md:inline hover:text-[#F3E5AB] transition-colors" data-testid="nav-origins">Origins</a>
          <a href="/#about" className="hidden md:inline hover:text-[#F3E5AB] transition-colors" data-testid="nav-about">Our Story</a>
          <Link to="/login" className="hidden sm:inline hover:text-[#F3E5AB] transition-colors" data-testid="nav-portal">Portal</Link>
          <button onClick={() => setOpen(true)} className="relative text-[#F3E5AB]" data-testid="cart-drawer-toggle" aria-label="Open cart">
            <ShoppingBag className="h-5 w-5" strokeWidth={1.4} />
            {count > 0 && (
              <span className="absolute -top-2 -right-2.5 h-4 min-w-4 px-1 rounded-full bg-[#8B1E1E] text-[10px] text-white grid place-items-center" data-testid="cart-count">
                {count}
              </span>
            )}
          </button>
        </div>
      </nav>
    </header>
  );
}
