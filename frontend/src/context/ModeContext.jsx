import { createContext, useContext, useEffect, useState } from "react";

// The looks a shopper can choose. Each one is a palette in index.css ([data-mode="…"]), a display
// typeface and its own backdrop (Backdrop.jsx). `swatch` previews it in the picker.
export const MODES = [
  { k: "default", l: "Default", d: "Blue and white, like hand-painted porcelain", swatch: ["#F2F1EC", "#1F3FA6", "#B03C2A"] },
  { k: "christmas", l: "Christmas", d: "Snow, fir trees and Santa on festive red", swatch: ["#8A1218", "#174D2E", "#F6C744"] },
  { k: "festive", l: "Festive", d: "Diwali night by the river, with fireworks", swatch: ["#160E30", "#FFB734", "#D6336C"] },
  { k: "fun", l: "Fun", d: "Bubblegum pink, sprinkles, toys and jhumkas", swatch: ["#F7BEDE", "#A3247E", "#FFD23F"] },
];

// Typefaces beyond the default ones, fetched only when that look is chosen
export const FONTS = {
  christmas: "Berkshire+Swash",
  festive: "Yatra+One",
  fun: "Baloo+2:wght@600;700;800&family=Nunito:wght@400;600;700",
};

const KEY = "ao-mode";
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

export function loadFont(mode) {
  const family = FONTS[mode];
  const id = `ao-font-${mode}`;
  if (!family || document.getElementById(id)) return;
  const link = document.createElement("link");
  link.id = id;
  link.rel = "stylesheet";
  link.href = `https://fonts.googleapis.com/css2?family=${family}&display=swap`;
  document.head.appendChild(link);
}

const Ctx = createContext({ mode: "default", setMode: () => {} });

export function ModeProvider({ children }) {
  const [mode, set] = useState(readMode);
  useEffect(() => {
    document.documentElement.dataset.mode = mode;
    loadFont(mode);
  }, [mode]);
  const setMode = (m) => {
    if (!known(m)) return;
    localStorage.setItem(KEY, m);
    set(m);
  };
  return <Ctx.Provider value={{ mode, setMode }}>{children}</Ctx.Provider>;
}

export const useMode = () => useContext(Ctx);
