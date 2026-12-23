import { useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { Heart, Menu, ShoppingBag, UserRound } from "lucide-react";
import { SideMenu } from "@/components/site/SideMenu";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import { useAuth } from "@/context/AuthContext";
import { Logo } from "@/components/site/Logo";
import { CategoryBar } from "@/components/site/CategoryBar";
import { ShadeToggle } from "@/components/site/ShadeToggle";
import { Notifications } from "@/components/site/Notifications";
import { HeaderSearch } from "@/components/site/HeaderSearch";

const LINKS = [
  { to: "/store", label: "Home", id: "nav-store", match: (l) => l.pathname === "/store" },
  { to: "/shop?section=hot", label: "Hot", id: "nav-hot", match: (l) => l.search.includes("section=hot") },
  { to: "/shop?section=fresh", label: "New arrivals", id: "nav-fresh", match: (l) => l.search.includes("section=fresh") },
];
const LAST = { to: "/special-requests", label: "Special requests", id: "nav-requests", match: (l) => l.pathname === "/special-requests" };

function Count({ n, bump = 0 }) {
  const still = useReducedMotion();
  if (!n) return null;
  return (
    <motion.span
      key={bump}
      initial={still ? false : { scale: 1.6 }}
      animate={{ scale: 1 }}
      transition={{ type: "spring", stiffness: 500, damping: 14 }}
      className="absolute -top-1.5 -right-2 h-4 min-w-4 px-1 rounded-full bg-ao-btn text-[12px] font-bold text-ao-btn-ink grid place-items-center"
    >
      {n}
    </motion.span>
  );
}

const icon = "relative grid place-items-center h-10 w-9 sm:h-11 sm:w-11 rounded-full text-ao-ink hover:bg-ao-ink/5 transition-colors";

// The strip above the header. It scrolls away; the header under it stays.
function TopBar({ user }) {
  return (
    <div className="bg-ao-btn text-ao-btn-ink" data-testid="top-bar">
      <div className="mx-auto max-w-[1520px] px-4 sm:px-8 xl:px-12 h-9 flex items-center justify-center lg:justify-between gap-6 text-[16px]">
        <p className="truncate">Handmade across India, delivered worldwide</p>
        <nav aria-label="About and help" className="hidden lg:flex items-center gap-7">
          {user && user.role === "admin" && <Link to="/admin" className="hover:underline underline-offset-4" data-testid="nav-admin-button">Admin</Link>}
          <Link to="/home" className="hover:underline underline-offset-4">Our story</Link>
          <Link to="/help" className="hover:underline underline-offset-4">Need help?</Link>
        </nav>
      </div>
    </div>
  );
}

// The logo at the left, the search in the middle, the shopper's own things at the right; under
// them a row of links and categories. The menu button in the top left corner opens every category
// and state at any width. On phones and tablets the search takes the second row.
export function BoutiqueHeader() {
  const loc = useLocation();
  const { count, bump, setOpen } = useCart();
  const { count: saved } = useWishlist();
  const { user } = useAuth();
  const [menu, setMenu] = useState(false);
  const [tab, setTab] = useState("categories");
  const openMenu = (t) => {
    setTab(t);
    setMenu(true);
  };
  // The search page has its own, larger search box
  const searching = loc.pathname === "/search";

  const pageLink = (l) => {
    const on = l.match(loc);
    return (
      <Link key={l.label} to={l.to} aria-current={on ? "page" : undefined} className={`relative shrink-0 text-[17px] whitespace-nowrap transition-colors ${on ? "text-ao-accent" : "text-ao-ink-2 hover:text-ao-ink"}`} data-testid={l.id}>
        {l.label}
        {on && <motion.span layoutId="nav-underline" className="absolute inset-x-0 -bottom-1.5 h-0.5 bg-ao-accent" />}
      </Link>
    );
  };

  return (
    <>
      <TopBar user={user} />
      <header className="sticky top-0 z-50 border-b border-ao-line ao-sheen ao-bar" data-testid="site-header">
        <div className="mx-auto max-w-[1520px] px-3 sm:px-8 xl:px-12 py-2.5 lg:py-3.5 flex flex-wrap lg:flex-nowrap items-center gap-x-1 sm:gap-x-3 lg:gap-x-5 2xl:gap-x-8 gap-y-2.5">
          <button onClick={() => openMenu("categories")} className={`${icon} shrink-0 lg:flex lg:items-center lg:gap-2 lg:w-auto lg:px-3 lg:-ml-3`} aria-label="Menu: categories, states, account and orders" aria-expanded={menu} data-testid="nav-menu">
            <Menu className="h-6 w-6" strokeWidth={1.6} />
            <span className="hidden lg:inline text-[17px]">Menu</span>
          </button>
          <Logo />

          {!searching && <HeaderSearch className="order-last lg:order-none w-full lg:w-auto lg:min-w-0 lg:flex-1 lg:max-w-[640px] lg:mx-auto" />}

          <div className="ml-auto flex items-center justify-end sm:gap-1 shrink-0">
            <ShadeToggle className={`${icon} max-sm:hidden`} />
            <Notifications className={icon} />
            <NavLink to="/wishlist" className={`${icon} max-[479px]:hidden`} aria-label={`Wishlist, ${saved} saved`} data-testid="nav-wishlist">
              <Heart className="h-[22px] w-[22px]" strokeWidth={1.6} />
              <Count n={saved} bump={saved} />
            </NavLink>
            <button onClick={() => openMenu("account")} className={`${icon} xl:flex xl:items-center xl:gap-2 xl:w-auto xl:px-3`} data-testid={user ? "nav-account" : "nav-signin"}>
              <UserRound className="h-[22px] w-[22px] shrink-0" strokeWidth={1.6} />
              <span className="sr-only xl:not-sr-only xl:max-w-[150px] xl:truncate xl:text-[17px]">{user ? user.name.split(" ")[0] : "Sign in / Register"}</span>
            </button>
            <button onClick={() => setOpen(true)} className={icon} aria-label={`Open bag, ${count} items`} data-testid="cart-drawer-toggle">
              <ShoppingBag className="h-[22px] w-[22px]" strokeWidth={1.6} />
              <Count n={count} bump={bump} />
            </button>
          </div>
        </div>
        <div className="hidden lg:block"><CategoryBar lead={LINKS.map(pageLink)} tail={pageLink(LAST)} onAll={() => openMenu("categories")} /></div>

        <SideMenu open={menu} setOpen={setMenu} tab={tab} setTab={setTab} />
      </header>
    </>
  );
}
