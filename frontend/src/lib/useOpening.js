import { useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";

// The home page's opening animation plays at most once in this long on each device; in between, the
// picture is simply there, finished.
export const REST = 2 * 60 * 60 * 1000;
const KEY = "ao_opening";

const read = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {};
  } catch {
    return {};
  }
};

// Whether a theme's opening should be still: it has played lately, or the visitor prefers less motion.
// Decided once, as the picture appears, so nothing stops halfway. Each theme has its own turn.
export function useOpening(theme) {
  const less = useReducedMotion();
  const [rested] = useState(() => {
    const ago = Date.now() - read()[theme];
    return ago >= 0 && ago < REST;
  });
  useEffect(() => {
    if (!rested) localStorage.setItem(KEY, JSON.stringify({ ...read(), [theme]: Date.now() }));
  }, [rested, theme]);
  return Boolean(less || rested);
}
