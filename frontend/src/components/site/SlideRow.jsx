import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

const arrow = "h-11 w-11 grid place-items-center rounded-full border border-ao-line-strong text-ao-ink bg-ao-raised transition-colors hover:border-ao-accent hover:text-ao-accent disabled:opacity-35 disabled:pointer-events-none";

// A row that slides sideways: swipe it, or step through it with the arrows, which only appear
// when there is more to see than fits. `side` puts the heading in a column beside the row on wide
// screens; otherwise it sits above.
export function SlideRow({ title, note, action, side = false, children, testId }) {
  const row = useRef(null);
  const [at, setAt] = useState({ start: true, end: true });

  const look = () => {
    const el = row.current;
    setAt({ start: el.scrollLeft <= 2, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 2 });
  };
  useEffect(() => {
    look();
    window.addEventListener("resize", look);
    return () => window.removeEventListener("resize", look);
  }, [children]);
  const step = (dir) => row.current.scrollBy({ left: dir * row.current.clientWidth * 0.8, behavior: "smooth" });

  return (
    <section className={`mx-auto max-w-[1520px] px-4 sm:px-8 xl:px-12 pt-14 sm:pt-20 ${side ? "lg:grid lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-12 lg:items-center" : ""}`} data-testid={testId}>
      <div className={side ? "" : "flex items-end justify-between gap-6"}>
        <div>
          <h2 className="font-display text-[32px] sm:text-[40px] leading-[1.1] text-ao-ink">{title}</h2>
          <p className="mt-2 text-[17px] leading-[1.6] text-ao-muted">{note}</p>
          {action && <div className="mt-6 hidden lg:block">{action}</div>}
        </div>
        {!(at.start && at.end) && (
          <div className={`hidden sm:flex gap-2 shrink-0 ${side ? "mt-6" : ""}`}>
            <button onClick={() => step(-1)} disabled={at.start} className={arrow} aria-label={`Back through ${title}`}><ChevronLeft className="h-5 w-5" /></button>
            <button onClick={() => step(1)} disabled={at.end} className={arrow} aria-label={`More of ${title}`}><ChevronRight className="h-5 w-5" /></button>
          </div>
        )}
      </div>
      <div ref={row} onScroll={look} className="mt-7 lg:mt-8 -mx-4 px-4 sm:mx-0 sm:px-0 flex gap-3 sm:gap-6 overflow-x-auto snap-x snap-mandatory scroll-px-4 sm:scroll-px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" data-testid={`${testId}-row`}>
        {children}
      </div>
      {action && <div className="mt-7 lg:hidden">{action}</div>}
    </section>
  );
}
