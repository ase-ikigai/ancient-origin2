import { flushSync } from "react-dom";

// How everything on the site moves, in one place. The same values are in index.css as --ao-glide and
// --ao-ease, and the reasons are in .claude/skills/apple-like-animation/SKILL.md.

// Sets off at once and takes its time to settle: for what answers a press or arrives on the screen
export const GLIDE = [0.32, 0.72, 0, 1];
// The same feeling with no fixed end, so it can change its mind halfway. No bounce.
export const SPRING = { type: "spring", bounce: 0, duration: 0.55 };
// A little life, for small things that land: a parcel, a badge
export const LAND = { type: "spring", bounce: 0.28, duration: 0.7 };

export const lessMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Makes a change to the page as one smooth dissolve from what was there, where the browser can (the
// ::view-transition rules in index.css). Anywhere else the change simply happens.
export function glide(change) {
  if (!document.startViewTransition || lessMotion() || document.visibilityState === "hidden") return change();
  const page = document.documentElement;
  page.dataset.gliding = "";
  const t = document.startViewTransition(() => flushSync(change));
  glide.gliding = t;
  // `ready` is refused when another change overtakes this one, which is fine: both still happen
  t.ready.catch(() => {});
  return t.finished.catch(() => {}).then(() => {
    if (glide.gliding === t) delete page.dataset.gliding;
  });
}

// The photograph pressed in a list grows into the one at the top of the item's own page. Only one
// thing on the page can hold the name at a time.
export const PIECE = "piece";
export function carry(photo) {
  document.querySelectorAll("[data-piece]").forEach((el) => { el.style.viewTransitionName = "none"; });
  if (photo) photo.style.viewTransitionName = PIECE;
}
