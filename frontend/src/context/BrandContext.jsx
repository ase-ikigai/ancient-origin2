import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";

// The company's name, line, logo, contact details and theme, which the owner sets in the workspace under
// Company. Until they're loaded (or if they can't be) the store shows these.
export const DEFAULT_BRAND = { name: "The Ancient Origins", tagline: "Wear a story, carry a legacy.", logo_url: "", email: "", phone: "", address: "", theme: "default", shipping_note: "" };
const KEY = "ao_brand";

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
  const setBrand = useCallback((b) => {
    localStorage.setItem(KEY, JSON.stringify(b));
    set({ ...DEFAULT_BRAND, ...b });
  }, []);
  useEffect(() => {
    api.get("/brand").then((r) => setBrand(r.data)).catch(() => {});
  }, [setBrand]);
  useEffect(() => {
    document.title = brand.name;
  }, [brand.name]);
  const value = useMemo(() => ({ brand, setBrand }), [brand, setBrand]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useBrand = () => useContext(Ctx);
