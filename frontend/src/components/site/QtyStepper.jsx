import { motion, AnimatePresence } from "framer-motion";
import { Minus, Plus, Trash2 } from "lucide-react";

// How many of a piece. In the bag it is given `onRemove`, and at one the minus becomes a bin that takes the
// piece out; elsewhere it stops at one.
export function QtyStepper({ qty, setQty, max = 20, min = 1, small = false, onRemove, name = "" }) {
  const bin = Boolean(onRemove) && qty <= min;
  const Less = bin ? Trash2 : Minus;
  return (
    <div className="inline-flex items-center rounded-md border border-ao-line" role="group" aria-label="Quantity">
      <button onClick={() => (bin ? onRemove() : setQty(Math.max(min, qty - 1)))} disabled={qty <= min && !bin} className={`${small ? "h-10 w-10 sm:h-9 sm:w-9" : "h-10 w-10"} grid place-items-center text-ao-ink disabled:opacity-35`} aria-label={bin ? `Take ${name} out of the bag` : "One fewer"} data-testid="qty-dec"><Less className="h-4 w-4" strokeWidth={1.6} /></button>
      <span className="w-9 text-center tabular-nums overflow-hidden" aria-live="polite" data-testid="qty-value">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span key={qty} initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -12, opacity: 0 }} transition={{ duration: 0.18 }} className="block">{qty}</motion.span>
        </AnimatePresence>
      </span>
      <button onClick={() => setQty(Math.min(max, qty + 1))} disabled={qty >= max} className={`${small ? "h-10 w-10 sm:h-9 sm:w-9" : "h-10 w-10"} grid place-items-center text-ao-ink disabled:opacity-35`} aria-label="One more" data-testid="qty-inc"><Plus className="h-4 w-4" strokeWidth={1.6} /></button>
    </div>
  );
}
