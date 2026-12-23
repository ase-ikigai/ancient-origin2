import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useState } from "react";
import { useBrand } from "@/context/BrandContext";

// The themes the shop can wear, chosen for everyone by the owner under Company. Each one is a pair of
// palettes in index.css ([data-mode="…"], one light and one dark) and its own backdrop (Backdrop.jsx);
// the typefaces are the same in every look. `swatch` previews it, and `shade` is the one it was drawn
// in, which every device shows until someone chooses light or dark there for that theme.
export const MODES = [
  { k: "default", l: "Default", shade: "light", d: "Blue and white, like hand-painted porcelain", swatch: ["#F2F1EC", "#1F3FA6", "#B03C2A"] },
  { k: "christmas", l: "Christmas", shade: "dark", d: "Snow, fir trees and Santa on festive red", swatch: ["#8A1218", "#174D2E", "#F6C744"] },
  { k: "festive", l: "Festive", shade: "dark", d: "Diwali night by the river, with fireworks", swatch: ["#160E30", "#FFB734", "#D6336C"] },
  { k: "fun", l: "Fun", shade: "light", d: "Bubblegum pink, sprinkles, toys and jhumkas", swatch: ["#F7BEDE", "#A3247E", "#FFD23F"] },
  { k: "handicrafts", l: "Handicrafts", shade: "light", d: "Patchwork, mirror work and embroidery: Ajrak, Sujani and Rajasthani jackets", swatch: ["#FFF6EA", "#D6336C", "#14A3A3"] },
  { k: "blockprint", l: "Block Print", shade: "light", d: "Hand block printing on harda yellow: a printing workshop", swatch: ["#E9BE5C", "#8E2A1E", "#2B1A10"] },
  { k: "handwork", l: "Hand Work", shade: "light", d: "Artisans' hands at work: printing, embroidery, pottery and clay", swatch: ["#FBD5C1", "#A8361F", "#2F49AE"] },
];

// Kept with the theme it was chosen in ("christmas:light"). Kept on its own, as it once was, a choice made
// long ago under one theme changed the next one too, and two devices showed the same theme in different colours.
const KEY = "ao_shade";
const Ctx = createContext({ mode: "default", shade: "light", setShade: () => {} });

// Marks the page with the shop's theme and this person's light or dark. A theme this version
// doesn't know falls back to the default. It is marked before the page is drawn, so nobody sees the
// wrong colours flash past.
export function ModeProvider({ children }) {
  const { brand } = useBrand();
  const [chosen, choose] = useState(() => localStorage.getItem(KEY));
  const look = MODES.find((m) => m.k === brand.theme) || MODES[0];
  const shade = ["light", "dark"].find((s) => chosen === `${look.k}:${s}`) || look.shade;
  const setShade = useCallback((s) => {
    localStorage.setItem(KEY, `${look.k}:${s}`);
    choose(`${look.k}:${s}`);
  }, [look.k]);
  useLayoutEffect(() => {
    Object.assign(document.documentElement.dataset, { mode: look.k, shade });
  }, [look.k, shade]);
  const value = useMemo(() => ({ mode: look.k, shade, setShade }), [look.k, shade, setShade]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useMode = () => useContext(Ctx);
