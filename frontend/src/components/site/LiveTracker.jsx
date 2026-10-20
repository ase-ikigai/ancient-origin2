import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { api, fmtDate } from "@/lib/api";

const FLOW = ["Placed", "Accepted", "Weaving", "Ready", "Dispatched", "Delivered"];

export function LiveTracker({ orderNumber }) {
  const [t, setT] = useState(null);

  useEffect(() => {
    const load = () => api.get(`/track/${orderNumber}`).then((r) => setT(r.data)).catch(() => {});
    load();
    const id = setInterval(load, 5000);
    return () => clearInterval(id);
  }, [orderNumber]);

  if (!t) return null;
  const reached = Math.max(0, FLOW.indexOf(t.public_status));
  const atOf = (s) => t.steps.filter((x) => x.status === s).pop()?.at;

  return (
    <div className="mt-10 text-left max-w-md mx-auto rounded-sm border border-[#C4A574]/20 bg-[#181614]/80 p-6" data-testid="live-tracker">
      <div className="flex items-center justify-between">
        <p className="font-display text-lg">Live order status</p>
        <span className="flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] text-emerald-400"><span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" /> live</span>
      </div>
      <p className="text-xs text-[#6F685E] mt-1">Updates appear here as soon as the admin confirms them.</p>
      <ol className="mt-5 space-y-3">
        {FLOW.map((s, i) => (
          <li key={s} className="flex items-center gap-3" data-testid={`tracker-step-${s.toLowerCase()}`}>
            <span className={`h-6 w-6 rounded-full grid place-items-center border ${i <= reached ? "bg-[#C4A574] border-[#C4A574] text-[#100F0D]" : "border-[#C4A574]/25 text-transparent"}`}><Check className="h-3.5 w-3.5" /></span>
            <span className={`text-sm ${i <= reached ? "text-[#F2EDE4]" : "text-[#6F685E]"}`}>{s}</span>
            {i <= reached && atOf(s) && <span className="ml-auto text-[11px] text-[#6F685E]">{fmtDate(atOf(s))}</span>}
          </li>
        ))}
      </ol>
      {t.public_status === "Cancelled" && <p className="text-sm text-[#C9915F] mt-4">This order was cancelled.</p>}
    </div>
  );
}
