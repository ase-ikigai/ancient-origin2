import { useEffect } from "react";

// What catches the light: cards, panels and buttons
const LIT = "[data-glass], .bq-btn, .bq-ghost, .btn-primary, .btn-outline";

// Light on glass. Follows the mouse, and tells whatever it is over where it is: --px and --py in
// pixels for the light, --gx and --gy from -1 to 1 for the tilt. index.css does the rest, so nothing
// in React runs while the mouse moves. One listener for the whole site, at most once a frame.
export function Glass() {
  useEffect(() => {
    let on = null;
    let frame = 0;
    let last = null;
    const paint = () => {
      frame = 0;
      const el = last.target?.closest?.(LIT) || null;
      if (on && on !== el) delete on.dataset.lit;
      on = el;
      if (!el) return;
      const box = el.getBoundingClientRect();
      const [x, y] = [last.clientX - box.left, last.clientY - box.top];
      el.dataset.lit = "";
      el.style.setProperty("--px", `${Math.round(x)}px`);
      el.style.setProperty("--py", `${Math.round(y)}px`);
      el.style.setProperty("--gx", ((2 * x) / (box.width || 1) - 1).toFixed(3));
      el.style.setProperty("--gy", ((2 * y) / (box.height || 1) - 1).toFixed(3));
    };
    const move = (e) => {
      if (e.pointerType === "touch") return;
      last = e;
      if (!frame) frame = requestAnimationFrame(paint);
    };
    const leave = () => {
      if (on) delete on.dataset.lit;
      on = null;
    };
    document.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", leave);
    };
  }, []);
  return null;
}
