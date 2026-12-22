import { createContext, useContext, useEffect, useState } from "react";

// The looks a shopper can choose. Each one is a palette in index.css ([data-mode="…"]) and its own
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

const KEY = "ao-mode";
const DOCK = "ao-looks-dock";
const known = (k) => MODES.some((m) => m.k === k);

// A link can open the shop in a look (?look=christmas); otherwise the shopper's last choice
export function readMode() {
  const asked = new URLSearchParams(window.location.search).get("look");
  if (known(asked)) {
    localStorage.setItem(KEY, asked);
    return asked;
  }
  const saved = localStorage.getItem(KEY);
  return known(saved) ? saved : "default";
}

const Ctx = createContext({ mode: "default", setMode: () => {}, dockOpen: false, setDockOpen: () => {} });

export function ModeProvider({ children }) {
  const [mode, set] = useState(readMode);
  // The bar of looks along the bottom stays open until the shopper hides it, and stays hidden after
  const [dockOpen, setDock] = useState(() => localStorage.getItem(DOCK) !== "closed");
  const setDockOpen = (open) => {
    localStorage.setItem(DOCK, open ? "open" : "closed");
    setDock(open);
  };
  useEffect(() => {
    document.documentElement.dataset.mode = mode;
  }, [mode]);
  const setMode = (m) => {
    if (!known(m)) return;
    localStorage.setItem(KEY, m);
    set(m);
  };
  return <Ctx.Provider value={{ mode, setMode, dockOpen, setDockOpen }}>{children}</Ctx.Provider>;
}

export const useMode = () => useContext(Ctx);
