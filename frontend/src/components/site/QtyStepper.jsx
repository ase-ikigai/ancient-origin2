import { motion, AnimatePresence } from "framer-motion";
import { Minus, Plus } from "lucide-react";

export function QtyStepper({ qty, setQty, max = 20, min = 1, small = false }) {
  return (
    <div className="inline-flex items-center rounded-md border border-[#2B4A6B]" role="group" aria-label="Quantity">
      <button onClick={() => setQty(Math.max(min, qty - 1))} disabled={qty <= min} className={`${small ? "h-8 w-8" : "h-10 w-10"} grid place-items-center text-[#EEF3FC] disabled:opacity-35`} aria-label="One fewer" data-testid="qty-dec"><Minus className="h-4 w-4" strokeWidth={1.6} /></button>
      <span className="w-9 text-center tabular-nums overflow-hidden" aria-live="polite" data-testid="qty-value">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span key={qty} initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -12, opacity: 0 }} transition={{ duration: 0.18 }} className="block">{qty}</motion.span>
        </AnimatePresence>
      </span>
      <button onClick={() => setQty(Math.min(max, qty + 1))} disabled={qty >= max} className={`${small ? "h-8 w-8" : "h-10 w-10"} grid place-items-center text-[#EEF3FC] disabled:opacity-35`} aria-label="One more" data-testid="qty-inc"><Plus className="h-4 w-4" strokeWidth={1.6} /></button>
    </div>
  );
}
