import { createContext, useContext, useEffect, useState } from "react";

const CartCtx = createContext(null);

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => JSON.parse(localStorage.getItem("ao_cart") || "[]"));
  const [open, setOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem("ao_cart", JSON.stringify(items));
  }, [items]);

  // bump changes on every add, so the bag icon can answer it with a small nudge
  const [bump, setBump] = useState(0);
  const add = (p, qty = 1, { open: show = true } = {}) => {
    setItems((prev) => {
      const ex = prev.find((i) => i.id === p.id);
      if (ex) return prev.map((i) => (i.id === p.id ? { ...i, qty: Math.min(i.qty + qty, 20) } : i));
      return [...prev, { id: p.id, name: p.name, price: p.sale_price || p.price, image_url: p.image_url, origin: p.origin, qty: Math.min(qty, 20) }];
    });
    setBump((n) => n + 1);
    if (show) setOpen(true);
  };
  const setQty = (id, qty) => setItems((prev) => (qty < 1 ? prev.filter((i) => i.id !== id) : prev.map((i) => (i.id === id ? { ...i, qty: Math.min(qty, 20) } : i))));
  const remove = (ids) => setItems((prev) => prev.filter((i) => !ids.includes(i.id)));
  const total = items.reduce((s, i) => s + i.price * i.qty, 0);
  const count = items.reduce((s, i) => s + i.qty, 0);

  return <CartCtx.Provider value={{ items, add, bump, setQty, remove, total, count, open, setOpen }}>{children}</CartCtx.Provider>;
}

export const useCart = () => useContext(CartCtx);
