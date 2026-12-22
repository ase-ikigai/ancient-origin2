import { Link } from "react-router-dom";
import { ContactLines } from "@/components/site/ContactLines";
import { Trees } from "@/components/site/LookArt";
import { useMode } from "@/context/ModeContext";
import { useBrand } from "@/context/BrandContext";
import { Logo } from "@/components/site/Logo";
import { useCategories } from "@/context/CategoriesContext";

const link = "block py-1.5 hover:text-ao-accent";

function Column({ title, children }) {
  return (
    <nav aria-label={title} className="text-[17px] text-ao-ink-2">
      <p className="mb-3 text-[17px] font-bold text-ao-ink">{title}</p>
      {children}
    </nav>
  );
}

export function BoutiqueFooter() {
  const { roots } = useCategories();
  const { brand } = useBrand();
  const { mode } = useMode();
  const stocked = roots.filter((r) => r.total > 0).slice(0, 5);
  return (
    <footer className="relative mt-20 sm:mt-28" data-testid="site-footer">
      {mode === "christmas" && <Trees className="-mb-2" />}
      <div className="relative border-t border-ao-line bg-ao-sunk">
      <div className="mx-auto max-w-[1520px] px-4 sm:px-8 xl:px-12 py-14 grid grid-cols-2 lg:grid-cols-[1.7fr_1fr_1fr_1fr] gap-x-8 gap-y-10">
        <div className="col-span-2 lg:col-span-1">
          <Logo />
          <p className="mt-6 max-w-[36ch] text-[17px] leading-[1.7] text-ao-muted">Sarees, jewellery and pieces for the home, straight from the towns that made them famous.</p>
          <ContactLines className="mt-4 text-[17px] text-ao-ink-2" />
        </div>
        <Column title="Shop">
          <Link to="/shop" className={link}>Everything</Link>
          <Link to="/shop?section=fresh" className={link}>New arrivals</Link>
          {stocked.map((r) => <Link key={r.id} to={`/shop?category=${r.id}`} className={link} data-testid={`footer-cat-${r.id}`}>{r.name}</Link>)}
          <Link to="/special-requests" className={link}>Special requests</Link>
        </Column>
        <Column title="Your things">
          <Link to="/account?mode=login" className={link}>My account</Link>
          <Link to="/wishlist" className={link}>Wishlist</Link>
          <Link to="/bag" className={link}>Shopping bag</Link>
        </Column>
        <Column title="About us">
          <Link to="/home" className={link}>Our story</Link>
          <Link to="/intro" className={link} data-testid="footer-story">Watch the story</Link>
          <Link to="/help" className={link}>Need help?</Link>
          <Link to="/exchange" className={link}>Exchange policy</Link>
          <Link to="/privacy" className={link}>Privacy policy</Link>
          <Link to="/terms" className={link}>Terms and conditions</Link>
        </Column>
      </div>
      <div className="border-t border-ao-line/60">
        <div className="mx-auto max-w-[1520px] px-4 sm:px-8 xl:px-12 pt-5 pb-24 sm:pb-5 sm:pr-[190px] xl:pr-[190px] flex flex-col sm:flex-row justify-between gap-3 text-[17px] text-ao-faint">
          <p>© {new Date().getFullYear()} {brand.name}. Handwoven across India, delivered worldwide.</p>
          <Link to="/login" className="hover:text-ao-ink" data-testid="footer-portal-link">Staff portal</Link>
        </div>
      </div>
      </div>
    </footer>
  );
}
