import { useEffect, useState } from "react";
import { api } from "@/lib/api";

// Each craft borrows the colour of its own material: silk crimson, indigo dye,
// tanned leather, kantha thread green and Jaipur cobalt.
export const CRAFT_COLORS = {
  saree: "#A32626",
  handloom: "#3F5AA8",
  leather: "#A4622F",
  jacket: "#5E7F4E",
  "blue-pottery": "#2F6FD6",
};

export const CATEGORY_LABELS = {
  saree: "Saree",
  handloom: "Handloom",
  leather: "Leather",
  jacket: "Jacket",
  "blue-pottery": "Blue pottery",
  apparel: "Other (t-shirts etc.)",
};

let cache = null;
export function useCrafts() {
  const [crafts, setCrafts] = useState(cache);
  useEffect(() => {
    api.get("/categories").then((r) => {
      cache = r.data;
      setCrafts(r.data);
    }).catch(() => setCrafts((c) => c || []));
  }, []);
  return crafts;
}

export const clearCraftsCache = () => {
  cache = null;
};
