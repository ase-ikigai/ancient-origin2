import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { api } from "@/lib/api";

// The company's name, line, logo, contact details and theme, which the owner sets in the workspace under
// Company. Until they're loaded (or if they can't be) the store shows these.
export const DEFAULT_BRAND = { name: "The Ancient Origins", tagline: "Wear a story, carry a legacy.", logo_url: "", email: "", phone: "", address: "", theme: "default", shipping_note: "" };
const KEY = "ao_brand";
// How often an open page asks again, so that a new theme or name reaches everyone without a reload
export const EVERY = 15000;

const Ctx = createContext({ brand: DEFAULT_BRAND, setBrand: () => {} });

// What this device saw last, so a returning shopper never sees the old name flash past
function remembered() {
  try {
    return { ...DEFAULT_BRAND, ...JSON.parse(localStorage.getItem(KEY)) };
  } catch {
    return DEFAULT_BRAND;
  }
}

export function BrandProvider({ children }) {
  const [brand, set] = useState(remembered);
  const changes = useRef(0);
  const setBrand = useCallback((b) => {
    changes.current += 1;
    localStorage.setItem(KEY, JSON.stringify(b));
    const next = { ...DEFAULT_BRAND, ...b };
    set((now) => (JSON.stringify(now) === JSON.stringify(next) ? now : next));
  }, []);
  // Asked for at first, then again and again while the page is being looked at, and at once when someone
  // comes back to it: a phone keeps a page open for days
  useEffect(() => {
    const ask = () => {
      if (document.hidden) return;
      const before = changes.current; // an answer from before the owner saved is out of date
      api.get("/brand").then((r) => before === changes.current && setBrand(r.data)).catch(() => {});
    };
    ask();
    const timer = setInterval(ask, EVERY);
    document.addEventListener("visibilitychange", ask);
    window.addEventListener("pageshow", ask);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", ask);
      window.removeEventListener("pageshow", ask);
    };
  }, [setBrand]);
  useEffect(() => {
    document.title = brand.name;
  }, [brand.name]);
  const value = useMemo(() => ({ brand, setBrand }), [brand, setBrand]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useBrand = () => useContext(Ctx);
