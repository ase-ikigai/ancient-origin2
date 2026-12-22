import { createContext, useContext, useEffect } from "react";
import { useBrand } from "@/context/BrandContext";

// The themes the shop can wear, chosen for everyone by the owner under Company. Each one is a palette in index.css ([data-mode="…"]) and its own
// backdrop (Backdrop.jsx); the typefaces are the same in every look. `swatch` previews it.
export const MODES = [
  { k: "default", l: "Default", d: "Blue and white, like hand-painted porcelain", swatch: ["#F2F1EC", "#1F3FA6", "#B03C2A"] },
  { k: "christmas", l: "Christmas", d: "Snow, fir trees and Santa on festive red", swatch: ["#8A1218", "#174D2E", "#F6C744"] },
  { k: "festive", l: "Festive", d: "Diwali night by the river, with fireworks", swatch: ["#160E30", "#FFB734", "#D6336C"] },
  { k: "fun", l: "Fun", d: "Bubblegum pink, sprinkles, toys and jhumkas", swatch: ["#F7BEDE", "#A3247E", "#FFD23F"] },
  { k: "handicrafts", l: "Handicrafts", d: "Patchwork, mirror work and embroidery: Ajrak, Sujani and Rajasthani jackets", swatch: ["#FFF6EA", "#D6336C", "#14A3A3"] },
  { k: "blockprint", l: "Block Print", d: "Hand block printing on harda yellow: a printing workshop", swatch: ["#E9BE5C", "#8E2A1E", "#2B1A10"] },
  { k: "handwork", l: "Hand Work", d: "Artisans' hands at work: printing, embroidery, pottery and clay", swatch: ["#FBD5C1", "#A8361F", "#2F49AE"] },
];

const Ctx = createContext({ mode: "default" });

// Marks the page with the shop's theme. A name this version doesn't know falls back to the default.
export function ModeProvider({ children }) {
  const { brand } = useBrand();
  const mode = MODES.some((m) => m.k === brand.theme) ? brand.theme : "default";
  useEffect(() => {
    document.documentElement.dataset.mode = mode;
  }, [mode]);
  return <Ctx.Provider value={{ mode }}>{children}</Ctx.Provider>;
}

export const useMode = () => useContext(Ctx);
