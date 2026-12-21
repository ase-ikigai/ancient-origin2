import { useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { Heart, Menu, Search, ShoppingBag, UserRound, X } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import { useAuth } from "@/context/AuthContext";
import { Logo } from "@/components/site/Logo";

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
      className="absolute -top-1.5 -right-2 h-4 min-w-4 px-1 rounded-full bg-[#E9C48C] text-[10px] font-semibold text-[#2A170D] grid place-items-center"
    >
      {n}
    </motion.span>
  );
}

const icon = "relative grid place-items-center h-9 w-9 sm:h-10 sm:w-10 rounded-full text-[#F3E6D3] hover:bg-white/5 transition-colors";

export function BoutiqueHeader() {
  const loc = useLocation();
  const nav = useNavigate();
  const { count, bump, setOpen } = useCart();
  const { count: saved } = useWishlist();
  const { user, logout } = useAuth();
  const [menu, setMenu] = useState(false);
  const staff = user && user.role !== "customer";

  const signOut = () => {
    logout();
    localStorage.removeItem("ao_guest");
    nav("/account?mode=login");
  };

  return (
    <header className="sticky top-0 z-50 border-b border-[#4A3226] bg-[#22140E]/90 backdrop-blur-xl" data-testid="site-header">
      <nav className="mx-auto max-w-[1240px] h-[72px] px-3 sm:px-8 flex items-center gap-1.5 sm:gap-3">
        <button onClick={() => setMenu((m) => !m)} className={`${icon} md:hidden -ml-2`} aria-label={menu ? "Close menu" : "Open menu"} aria-expanded={menu} data-testid="nav-menu">
          {menu ? <X className="h-5 w-5" strokeWidth={1.5} /> : <Menu className="h-5 w-5" strokeWidth={1.5} />}
        </button>
        <span className="hidden sm:block"><Logo /></span>
        <span className="sm:hidden min-w-0 [&_span.block]:text-[17px]"><Logo compact /></span>

        <div className="hidden md:flex flex-1 justify-center items-center gap-9">
          {LINKS.map((l) => {
            const on = l.match(loc);
            return (
              <Link key={l.label} to={l.to} className={`relative py-2 text-[14px] transition-colors ${on ? "text-[#E9C48C]" : "text-[#E6D6C0] hover:text-white"}`} data-testid={l.label === "Home" ? "nav-store" : undefined}>
                {l.label}
                {on && <motion.span layoutId="nav-underline" className="absolute left-0 right-0 -bottom-0.5 h-px bg-[#E9C48C]" />}
              </Link>
            );
          })}
        </div>

        <div className="ml-auto md:ml-0 flex items-center gap-0.5 sm:gap-1.5">
          {staff && (
            <span className="hidden lg:flex items-center gap-4 mr-3 text-[13px] text-[#BFA58A]">
              {user.role === "admin" && <Link to="/admin" className="hover:text-[#E9C48C]" data-testid="nav-admin-button">Admin</Link>}
              <Link to="/manufacturer" className="hover:text-[#E9C48C]" data-testid="nav-manufacturer-button">Manufacturer</Link>
            </span>
          )}
          <NavLink to="/search" className={icon} aria-label="Search the collection" data-testid="nav-search"><Search className="h-[19px] w-[19px]" strokeWidth={1.5} /></NavLink>
          <NavLink to="/wishlist" className={`${icon} hidden sm:grid`} aria-label={`Wishlist, ${saved} saved`} data-testid="nav-wishlist">
            <Heart className="h-[19px] w-[19px]" strokeWidth={1.5} />
            <Count n={saved} bump={saved} />
          </NavLink>
          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger className={icon} aria-label="Your account" data-testid="nav-account"><UserRound className="h-[19px] w-[19px]" strokeWidth={1.5} /></DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="bg-[#2B1912] border-[#4A3226] text-[#F3E6D3] min-w-52">
                <DropdownMenuLabel className="font-normal text-[#BFA58A]">Signed in as <span className="text-[#F3E6D3]">{user.name}</span></DropdownMenuLabel>
                <DropdownMenuSeparator className="bg-[#4A3226]" />
                <DropdownMenuItem asChild><Link to="/wishlist">Wishlist</Link></DropdownMenuItem>
                <DropdownMenuItem asChild><Link to="/bag">Shopping bag</Link></DropdownMenuItem>
                <DropdownMenuItem onSelect={signOut} data-testid="nav-signout">Sign out</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Link to="/account?mode=login" className={icon} aria-label="Log in or create an account" data-testid="nav-signin"><UserRound className="h-[19px] w-[19px]" strokeWidth={1.5} /></Link>
          )}
          <button onClick={() => setOpen(true)} className={icon} aria-label={`Open bag, ${count} items`} data-testid="cart-drawer-toggle">
            <ShoppingBag className="h-[19px] w-[19px]" strokeWidth={1.5} />
            <Count n={count} bump={bump} />
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {menu && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.4, 0, 0.2, 1] }}
            className="md:hidden overflow-hidden border-t border-[#4A3226]"
          >
            <div className="px-4 py-3 flex flex-col">
              {[...LINKS, { to: "/wishlist", label: `Wishlist${saved ? ` (${saved})` : ""}` }, { to: "/bag", label: "Shopping bag" }].map((l) => (
                <Link key={l.label} to={l.to} onClick={() => setMenu(false)} className="py-3 font-display text-2xl text-[#F3E6D3] border-b border-[#4A3226]/60 last:border-0">
                  {l.label}
                </Link>
              ))}
              {staff && <Link to={user.role === "admin" ? "/admin" : "/manufacturer"} className="py-3 text-sm text-[#BFA58A]">Staff portal</Link>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
