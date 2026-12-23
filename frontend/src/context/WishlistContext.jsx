import { createContext, useContext, useEffect, useState } from "react";

const WishCtx = createContext(null);

// Saved pieces live on this device, as a snapshot of what the card showed when the heart was pressed
export function WishlistProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("ao_wishlist") || "[]");
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem("ao_wishlist", JSON.stringify(items));
  }, [items]);

  const has = (id) => items.some((i) => i.id === id);
  const toggle = (p) =>
    setItems((prev) =>
      prev.some((i) => i.id === p.id)
        ? prev.filter((i) => i.id !== p.id)
        : [...prev, { id: p.id, name: p.name, price: p.price, sale_price: p.sale_price, image_url: p.image_url, origin: p.origin, in_stock: p.in_stock, for_sale: p.for_sale }],
    );

  return <WishCtx.Provider value={{ items, has, toggle, count: items.length }}>{children}</WishCtx.Provider>;
}

export const useWishlist = () => useContext(WishCtx);
