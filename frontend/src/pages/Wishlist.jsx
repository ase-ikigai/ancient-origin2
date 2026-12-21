import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { BoutiqueHeader } from "@/components/site/BoutiqueHeader";
import { BoutiqueFooter } from "@/components/site/BoutiqueFooter";
import { ProductCard } from "@/components/site/ProductCard";
import { useWishlist } from "@/context/WishlistContext";

export default function Wishlist() {
  const { items } = useWishlist();
  return (
    <div className="boutique min-h-screen" data-testid="wishlist-page">
      <BoutiqueHeader />
      <div className="mx-auto max-w-[1520px] px-4 sm:px-8 xl:px-12 pt-10 sm:pt-14">
        <h1 className="font-display text-[40px] sm:text-[52px] leading-none text-ao-ink">Wishlist</h1>
        <p className="text-[16px] text-ao-muted mt-3">{items.length ? `${items.length} saved ${items.length === 1 ? "piece" : "pieces"}` : "Nothing saved yet"}</p>
        {items.length === 0 ? (
          <div className="py-12" data-testid="wishlist-empty">
            <p className="text-[17px] text-ao-ink-2 max-w-[46ch]">Tap the heart on any piece to keep it here. Your saved pieces stay on this device.</p>
            <Link to="/store#collection" className="bq-btn mt-7">Browse the collection</Link>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-3 sm:gap-x-6 gap-y-9">
            <AnimatePresence initial={false}>
              {items.map((p) => (
                <motion.div key={p.id} layout exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.25 } }}>
                  <ProductCard p={p} />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
      <BoutiqueFooter />
    </div>
  );
}
