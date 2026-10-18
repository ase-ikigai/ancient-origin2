import { Link, useNavigate } from "react-router-dom";
import { ShoppingBag, User, LogOut } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";

const pill = "rounded-full border border-[#D4AF37]/40 px-3 py-1.5 text-[#F3E5AB] hover:bg-[#D4AF37] hover:text-[#0B0907] transition-colors";

export function Header() {
  const { count, setOpen } = useCart();
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const isCustomer = user && user.role === "customer";
  const isStaff = user && (user.role === "admin" || user.role === "manufacturer");
  const adminTo = user?.role === "admin" ? "/admin" : "/login?role=admin";
  const mfrTo = user ? "/manufacturer" : "/login?role=manufacturer";

  const handleLogout = () => {
    logout();
    nav("/");
  };

  return (
    <header className="fixed top-4 inset-x-0 z-50 px-3 sm:px-4" data-testid="site-header">
      <nav className="mx-auto max-w-6xl flex items-center justify-between gap-2 rounded-full border border-[#D4AF37]/20 bg-[#14110E]/70 backdrop-blur-xl px-4 sm:px-5 py-2.5">
        <Link to="/" className="font-display font-semibold text-sm sm:text-base tracking-[0.25em] text-[#F3E5AB] shrink-0" data-testid="nav-logo">
          <span className="hidden lg:inline">ANCIENT ORIGIN</span><span className="lg:hidden">AO</span>
        </Link>
        <div className="flex items-center gap-2.5 sm:gap-5 text-[10px] sm:text-xs uppercase tracking-[0.15em] sm:tracking-[0.2em] text-[#A89F91]">
          <Link to="/store" className="hover:text-[#F3E5AB] transition-colors" data-testid="nav-store">Store</Link>
          <a href="/#origins" className="hidden md:inline hover:text-[#F3E5AB] transition-colors" data-testid="nav-origins">Origins</a>
          <a href="/#about" className="hidden md:inline hover:text-[#F3E5AB] transition-colors" data-testid="nav-about">Our Story</a>

          {isCustomer ? (
            <div className="flex items-center gap-2 sm:gap-3">
              <span className="hidden sm:flex items-center gap-1.5 text-[#F3E5AB] text-[10px] uppercase tracking-[0.15em]">
                <User className="h-3.5 w-3.5" strokeWidth={1.5} />
                {user.name.split(" ")[0]}
              </span>
              <button onClick={handleLogout} className="text-[#A89F91] hover:text-[#E06D3B] transition-colors" title="Sign out" data-testid="logout-button">
                <LogOut className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>
          ) : !isStaff ? (
            <Link to="/welcome" className={pill} data-testid="nav-signin-button">Sign In</Link>
          ) : null}

          {isStaff && (
            <>
              <Link to={adminTo} className={pill} data-testid="nav-admin-button">Admin</Link>
              <Link to={mfrTo} className={pill} data-testid="nav-manufacturer-button">Manufacturer</Link>
            </>
          )}

          <button onClick={() => setOpen(true)} className="relative text-[#F3E5AB] ml-1" data-testid="cart-drawer-toggle" aria-label="Open cart">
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
