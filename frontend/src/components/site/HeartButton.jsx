import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { Heart } from "lucide-react";
import { useWishlist } from "@/context/WishlistContext";

// Saving a piece fills the heart and sends one ring outward; unsaving just empties it
export function HeartButton({ p, className = "", size = "h-4 w-4", testid }) {
  const { has, toggle } = useWishlist();
  const still = useReducedMotion();
  const on = has(p.id);
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggle(p);
      }}
      aria-pressed={on}
      aria-label={on ? `Remove ${p.name} from wishlist` : `Save ${p.name} to wishlist`}
      className={`grid place-items-center rounded-full ${className}`}
      data-testid={testid || `wish-${p.id}`}
    >
      <AnimatePresence>
        {on && !still && (
          <motion.span
            key="ring"
            initial={{ scale: 0.6, opacity: 0.8 }}
            animate={{ scale: 2.2, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.55, ease: "easeOut" }}
            className="absolute inset-0 rounded-full border border-[#2CC4A5]"
          />
        )}
      </AnimatePresence>
      <motion.span key={String(on)} initial={still ? false : { scale: on ? 0.4 : 1.15 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 600, damping: 15 }}>
        <Heart className={`${size} transition-colors ${on ? "fill-[#2CC4A5] text-[#2CC4A5]" : "text-[#EEF3FC]"}`} strokeWidth={1.6} />
      </motion.span>
    </button>
  );
}
