import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { CANCELLED } from "@/lib/orderStates";
import { OrderSteps } from "@/components/site/OrderSteps";

export function LiveTracker({ orderNumber }) {
  const [t, setT] = useState(null);

  useEffect(() => {
    const load = () => api.get(`/track/${orderNumber}`).then((r) => setT(r.data)).catch(() => {});
    load();
    const id = setInterval(load, 5000);
    return () => clearInterval(id);
  }, [orderNumber]);

  if (!t) return null;

  return (
    <div className="mt-10 text-left max-w-md mx-auto rounded-sm border border-ao-accent/20 bg-ao-raised/80 p-6" data-testid="live-tracker">
      <div className="flex items-center justify-between">
        <p className="font-display text-[24px]">Live order status</p>
        <span className="flex items-center gap-2 text-[13px] uppercase tracking-[0.2em] text-ao-good"><span className="h-2 w-2 rounded-full bg-ao-good animate-pulse" /> live</span>
      </div>
      <p className="text-xs text-ao-faint mt-1">Updates appear here as soon as the admin confirms them.</p>
      <OrderSteps order={t} className="mt-5" />
      {t.public_status === CANCELLED && <p className="text-sm text-ao-pop mt-4">This order was cancelled.</p>}
    </div>
  );
}
