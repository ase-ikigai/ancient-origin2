import { fmtDate } from "@/lib/api";

const ROLE_CLS = { admin: "bg-[#D4AF37]", manufacturer: "bg-[#E06D3B]", customer: "bg-[#A89F91]" };

export function OrderTimeline({ timeline }) {
  return (
    <ol className="relative border-l border-[#D4AF37]/20 ml-2 space-y-6" data-testid="order-timeline">
      {timeline.map((e) => (
        <li key={e.id} className="pl-6 relative" data-testid={`timeline-entry-${e.id}`}>
          <span className={`absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full ${ROLE_CLS[e.by_role]}`} />
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-display text-sm">{e.status}</span>
            <span className="text-[10px] uppercase tracking-[0.15em] text-[#6E6558]">{e.by_role} · {e.by_name}</span>
          </div>
          {e.note && <p className="text-sm text-[#A89F91] mt-1">{e.note}</p>}
          <p className="text-[11px] text-[#6E6558] mt-1">{fmtDate(e.at)}</p>
        </li>
      ))}
    </ol>
  );
}
