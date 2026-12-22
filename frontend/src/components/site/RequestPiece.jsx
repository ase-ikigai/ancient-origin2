import { useState } from "react";
import { Link } from "react-router-dom";
import { RequestForm } from "@/components/site/RequestForms";

// Shown where a category or state has nothing to buy: an offer to take a request, already filled in
// with the shelf they're on.
export function RequestPiece({ category, state, className = "" }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`mx-auto max-w-[720px] py-16 text-center ${className}`} data-testid="request-piece">
      <p className="font-display text-[28px] sm:text-[32px] leading-snug text-ao-ink">This product is either not available or sold out. Want to place a request?</p>
      {open ? <div className="mt-8"><RequestForm category={category} state={state} /></div> : (
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <button onClick={() => setOpen(true)} className="bq-btn" data-testid="request-open">Place a request</button>
          <Link to="/special-requests?form=custom" className="bq-ghost">Have it custom made</Link>
          <Link to="/shop" className="bq-ghost">Show everything</Link>
        </div>
      )}
    </div>
  );
}
