import { Check } from "lucide-react";
import { ORDER_STEPS, WITH_COURIER } from "@/lib/orderStates";
import { fmtDate } from "@/lib/api";

// A length of pipe from one step's circle down to the next, filled once the order has passed along it
export const Pipe = ({ filled, className = "" }) => (
  <span aria-hidden className={`absolute w-2 border-x ${filled ? "border-ao-btn bg-ao-btn" : "border-ao-line-strong bg-ao-well"} ${className}`} data-testid={filled ? "pipe-filled" : "pipe-empty"}>
    <span className="absolute inset-y-0 left-px w-0.5 bg-white/35" />
  </span>
);

// How far an order has come, with the date of each step and the courier's tracking number once it has one
export function OrderSteps({ order, className = "" }) {
  const reached = Math.max(0, ORDER_STEPS.indexOf(order.public_status));
  const atOf = (s) => order.steps.filter((x) => x.status === s).pop()?.at;
  return (
    <ol className={className} aria-label="Progress">
      {ORDER_STEPS.map((s, i) => {
        const done = i <= reached;
        return (
          <li key={s} className="relative flex items-start gap-3 pb-5 last:pb-0" aria-current={i === reached ? "step" : undefined} data-testid={`order-step-${i + 1}`}>
            {i < ORDER_STEPS.length - 1 && <Pipe filled={i < reached} className="left-2 top-6 bottom-0" />}
            <span className={`relative shrink-0 h-6 w-6 rounded-full grid place-items-center border ${done ? "bg-ao-btn border-ao-btn text-ao-btn-ink" : "border-ao-line-strong text-transparent"}`}><Check className="h-3.5 w-3.5" /></span>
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
