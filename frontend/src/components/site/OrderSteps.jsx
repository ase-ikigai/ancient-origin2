import { Check } from "lucide-react";
import { ORDER_STEPS, WITH_COURIER } from "@/lib/orderStates";
import { fmtDate } from "@/lib/api";

// How far an order has come, with the date of each step and the courier's tracking number once it has one
export function OrderSteps({ order, className = "" }) {
  const reached = Math.max(0, ORDER_STEPS.indexOf(order.public_status));
  const atOf = (s) => order.steps.filter((x) => x.status === s).pop()?.at;
  return (
    <ol className={`space-y-3 ${className}`} aria-label="Progress">
      {ORDER_STEPS.map((s, i) => {
        const done = i <= reached;
        return (
          <li key={s} className="flex items-start gap-3" aria-current={i === reached ? "step" : undefined} data-testid={`order-step-${i + 1}`}>
            <span className={`shrink-0 h-6 w-6 rounded-full grid place-items-center border ${done ? "bg-ao-btn border-ao-btn text-ao-btn-ink" : "border-ao-line-strong text-transparent"}`}><Check className="h-3.5 w-3.5" /></span>
            <div className="min-w-0">
              <p className={`text-[16px] leading-6 ${done ? "text-ao-ink" : "text-ao-muted"}`}>{s}</p>
              {done && atOf(s) && <p className="text-[14px] text-ao-muted">{fmtDate(atOf(s))}</p>}
              {done && s === WITH_COURIER && order.tracking_number && (
                <p className="text-[15px] text-ao-ink-2">Courier tracking number: <span className="font-semibold text-ao-ink break-words select-all" data-testid="tracking-number">{order.tracking_number}</span></p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
