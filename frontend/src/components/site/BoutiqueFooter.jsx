import { Link } from "react-router-dom";
import { ContactLines } from "@/components/site/ContactLines";
import { useBrand } from "@/context/BrandContext";
import { Logo } from "@/components/site/Logo";
import { useCategories } from "@/context/CategoriesContext";

const link = "block py-1.5 hover:text-ao-accent";

function Column({ title, children }) {
  return (
    <nav aria-label={title} className="text-[16px] text-ao-ink-2">
      <p className="mb-3 text-[16px] font-bold text-ao-ink">{title}</p>
      {children}
    </nav>
  );
}

export function BoutiqueFooter() {
  const { roots } = useCategories();
  const { brand } = useBrand();
  const stocked = roots.filter((r) => r.total > 0).slice(0, 5);
  return (
    <footer className="mt-20 sm:mt-28 border-t border-ao-line bg-ao-sunk" data-testid="site-footer">
      <div className="mx-auto max-w-[1520px] px-4 sm:px-8 xl:px-12 py-14 grid grid-cols-2 lg:grid-cols-[1.7fr_1fr_1fr_1fr] gap-x-8 gap-y-10">
        <div className="col-span-2 lg:col-span-1">
          <Logo />
          <p className="mt-6 max-w-[36ch] text-[16px] leading-[1.7] text-ao-muted">Sarees, jewellery and pieces for the home, straight from the towns that made them famous.</p>
          <ContactLines className="mt-4 text-[16px] text-ao-ink-2" />
        </div>
        <Column title="Shop">
          <Link to="/store#collection" className={link}>Everything</Link>
          <Link to="/store?section=fresh#collection" className={link}>New arrivals</Link>
          {stocked.map((r) => <Link key={r.id} to={`/store?category=${r.id}#collection`} className={link} data-testid={`footer-cat-${r.id}`}>{r.name}</Link>)}
        </Column>
        <Column title="Your things">
          <Link to="/account?mode=login" className={link}>My account</Link>
          <Link to="/wishlist" className={link}>Wishlist</Link>
          <Link to="/bag" className={link}>Shopping bag</Link>
        </Column>
        <Column title="About us">
          <Link to="/who-we-are" className={link} data-testid="footer-who-we-are">Who we are</Link>
          <Link to="/home" className={link}>Our story</Link>
          <Link to="/intro" className={link} data-testid="footer-story">Watch the story</Link>
          <Link to="/help" className={link}>Need help?</Link>
        </Column>
      </div>
      <div className="border-t border-ao-line/60">
        <div className="mx-auto max-w-[1520px] px-4 sm:px-8 xl:px-12 py-5 flex flex-col sm:flex-row justify-between gap-3 text-[15px] text-ao-faint">
          <p>© {new Date().getFullYear()} {brand.name}. Handwoven across India, delivered worldwide.</p>
          <div className="flex gap-6">
            <Link to="/privacy" className="hover:text-ao-ink">Privacy</Link>
            <Link to="/terms" className="hover:text-ao-ink">Terms</Link>
            <Link to="/login" className="hover:text-ao-ink" data-testid="footer-portal-link">Staff portal</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
