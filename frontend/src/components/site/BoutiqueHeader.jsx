import { useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { Heart, Menu, Search, ShoppingBag, UserRound } from "lucide-react";
import { SideMenu } from "@/components/site/SideMenu";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import { useAuth } from "@/context/AuthContext";
import { Logo } from "@/components/site/Logo";
import { CategoryBar } from "@/components/site/CategoryBar";
import { ModePicker } from "@/components/site/ModePicker";

const LINKS = [
  { to: "/store", label: "Home", match: (l) => l.pathname === "/store" && !l.search.includes("section=fresh") },
  { to: "/store#collection", label: "Shop", match: (l) => l.pathname.startsWith("/saree") },
  { to: "/store?section=fresh#collection", label: "New arrivals", match: (l) => l.search.includes("section=fresh") },
  { to: "/home", label: "Our story", match: (l) => l.pathname === "/home" },
];

function Count({ n, bump = 0 }) {
  const still = useReducedMotion();
  if (!n) return null;
  return (
    <motion.span
      key={bump}
      initial={still ? false : { scale: 1.6 }}
      animate={{ scale: 1 }}
      transition={{ type: "spring", stiffness: 500, damping: 14 }}
      className="absolute -top-1.5 -right-2 h-4 min-w-4 px-1 rounded-full bg-ao-btn text-[12px] font-semibold text-ao-btn-ink grid place-items-center"
    >
      {n}
    </motion.span>
  );
}

const icon = "relative grid place-items-center h-9 w-9 sm:h-11 sm:w-11 rounded-full text-ao-ink hover:bg-ao-ink/5 transition-colors";

export function BoutiqueHeader() {
  const loc = useLocation();
  const { count, bump, setOpen } = useCart();
  const { count: saved } = useWishlist();
  const { user } = useAuth();
  const [menu, setMenu] = useState(false);
  const [tab, setTab] = useState("categories");
  const staff = user && user.role !== "customer";
  const openMenu = (t) => {
    setTab(t);
    setMenu(true);
  };

  return (
    <header className="sticky top-0 z-50 border-b border-ao-line ao-sheen backdrop-blur-xl" data-testid="site-header">
      {/* Three columns with the logo in the middle one, so the name sits at the centre of the bar.
          The page links fit beside the menu only on very wide screens; the menu holds them too. */}
      <nav className="mx-auto max-w-[1520px] h-[72px] md:h-[96px] px-3 sm:px-8 xl:px-12 flex md:grid md:grid-cols-[1fr_auto_1fr] items-center gap-1.5 sm:gap-3">
        <div className="flex items-center gap-8 min-w-0">
          <button onClick={() => openMenu("categories")} className="-ml-2 h-11 px-2 lg:pr-3 inline-flex items-center gap-2 rounded-full text-ao-ink hover:bg-ao-ink/5" aria-label="Open menu: categories, account and orders" aria-expanded={menu} data-testid="nav-menu">
            <Menu className="h-6 w-6" strokeWidth={1.6} /><span className="hidden lg:inline text-[17px]">Menu</span>
          </button>
          <div className="hidden 2xl:flex items-center gap-7">
            {LINKS.map((l) => {
            const on = l.match(loc);
            return (
              <Link key={l.label} to={l.to} className={`relative py-2 text-[17px] whitespace-nowrap transition-colors ${on ? "text-ao-accent" : "text-ao-ink-2 hover:text-ao-ink"}`} data-testid={l.label === "Home" ? "nav-store" : undefined}>
                {l.label}
                {on && <motion.span layoutId="nav-underline" className="absolute left-0 right-0 -bottom-0.5 h-px bg-ao-btn" />}
              </Link>
            );
            })}
          </div>
        </div>

        <span className="hidden md:block"><Logo /></span>
        <span className="md:hidden min-w-0"><Logo compact /></span>

        <div className="ml-auto md:ml-0 flex items-center justify-end gap-0.5 sm:gap-1.5">
          {staff && (
            <span className="hidden 2xl:flex items-center gap-4 mr-3 text-[15px] text-ao-muted">
              {user.role === "admin" && <Link to="/admin" className="hover:text-ao-accent" data-testid="nav-admin-button">Admin</Link>}
              <Link to="/manufacturer" className="hover:text-ao-accent" data-testid="nav-manufacturer-button">Manufacturer</Link>
            </span>
          )}
          {/* phones switch themes from the bar along the bottom, which leaves room for the name */}
          <ModePicker className={`${icon} max-sm:hidden`} />
          <NavLink to="/search" className={icon} aria-label="Search the collection" data-testid="nav-search"><Search className="h-[22px] w-[22px]" strokeWidth={1.6} /></NavLink>
          <NavLink to="/wishlist" className={`${icon} hidden sm:grid`} aria-label={`Wishlist, ${saved} saved`} data-testid="nav-wishlist">
            <Heart className="h-[22px] w-[22px]" strokeWidth={1.6} />
            <Count n={saved} bump={saved} />
          </NavLink>
          <button onClick={() => openMenu("account")} className={icon} aria-label={user ? "Your account" : "Log in or create an account"} data-testid={user ? "nav-account" : "nav-signin"}>
            <UserRound className="h-[22px] w-[22px]" strokeWidth={1.6} />
          </button>
          <button onClick={() => setOpen(true)} className={icon} aria-label={`Open bag, ${count} items`} data-testid="cart-drawer-toggle">
            <ShoppingBag className="h-[22px] w-[22px]" strokeWidth={1.6} />
            <Count n={count} bump={bump} />
          </button>
        </div>
      </nav>
      <CategoryBar />

      <SideMenu open={menu} setOpen={setMenu} tab={tab} setTab={setTab} />
    </header>
  );
}
