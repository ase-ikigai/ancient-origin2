import { Link, useNavigate } from "react-router-dom";
import { ArrowUpRight, ShoppingBag, UserRound, LogOut } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { Logo } from "@/components/site/Logo";
import { ModePicker } from "@/components/site/ModePicker";

const navLink = "text-[15px] text-ao-ink-2 hover:text-ao-ink transition-colors";

export function Header() {
  const { count, setOpen } = useCart();
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const staff = user && user.role !== "customer";
  const adminTo = user?.role === "admin" ? "/admin" : "/login?role=admin";
  const mfrTo = staff ? "/manufacturer" : "/login?role=manufacturer";
  const signOut = () => {
    logout();
    localStorage.removeItem("ao_guest");
    nav("/account?mode=login");
  };

  return (
    <header className="fixed top-0 inset-x-0 z-50 border-b border-ao-line ao-sheen backdrop-blur-xl" data-testid="site-header">
      <nav className="mx-auto max-w-[1400px] h-20 sm:h-24 px-4 sm:px-8 flex items-center justify-between gap-4">
        <span className="hidden sm:block"><Logo /></span>
        <span className="sm:hidden"><Logo compact /></span>

        <div className="hidden md:flex items-center gap-10 lg:gap-12">
          <Link to="/store" className={navLink} data-testid="nav-store">Sarees</Link>
          <a href="/home#about" className={navLink} data-testid="nav-about">Our story</a>
          <a href="/home#origins" className={navLink} data-testid="nav-origins">The craft</a>
        </div>

        <div className="flex items-center gap-4 sm:gap-6">
          <Link to="/store" className="hidden lg:inline-flex items-center gap-2 text-[15px] text-ao-accent-soft hover:text-ao-ink transition-colors" data-testid="nav-explore">
            Explore the collection <ArrowUpRight className="h-4 w-4" />
          </Link>
          <Link to="/store" className="md:hidden text-sm text-ao-ink-2" data-testid="nav-store-mobile">Sarees</Link>
          {staff ? (
            <span className="hidden sm:flex items-center gap-4 text-sm text-ao-muted">
              <Link to={adminTo} className="hover:text-ao-accent-soft" data-testid="nav-admin-button">Admin</Link>
              <Link to={mfrTo} className="hover:text-ao-accent-soft" data-testid="nav-manufacturer-button">Manufacturer</Link>
            </span>
          ) : (
            <Link to="/login" className="text-sm text-ao-muted hover:text-ao-accent-soft" data-testid="nav-portal">Portal</Link>
          )}
          {user?.role === "customer" ? (
            <button onClick={signOut} className="text-ao-accent-soft hover:text-ao-ink" title={`Signed in as ${user.name}. Sign out`} aria-label="Sign out" data-testid="nav-signout">
              <LogOut className="h-5 w-5" strokeWidth={1.4} />
            </button>
          ) : !user && (
            <Link to="/account?mode=login" className="text-ao-accent-soft hover:text-ao-ink" aria-label="Log in or create an account" data-testid="nav-signin">
              <UserRound className="h-5 w-5" strokeWidth={1.4} />
            </Link>
          )}
          <ModePicker className="text-ao-accent-soft hover:text-ao-ink" />
          <button onClick={() => setOpen(true)} className="relative text-ao-accent-soft hover:text-ao-ink" data-testid="cart-drawer-toggle" aria-label="Open cart">
            <ShoppingBag className="h-5 w-5" strokeWidth={1.4} />
            {count > 0 && (
              <span className="absolute -top-2 -right-2.5 h-4 min-w-4 px-1 rounded-full bg-ao-btn text-[10px] font-semibold text-ao-btn-ink grid place-items-center" data-testid="cart-count">
                {count}
              </span>
            )}
          </button>
        </div>
      </nav>
    </header>
  );
}
