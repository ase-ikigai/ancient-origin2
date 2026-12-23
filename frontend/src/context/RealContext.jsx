import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { api, errMsg } from "@/lib/api";

// Which items are marked as real products; all the others are trial ones. Only asked for when an admin
// is signed in, and the server tells nobody else. `real` is null until it is known.
const RealCtx = createContext(null);

export function RealProvider({ children }) {
  const { user } = useAuth();
  const admin = user?.role === "admin";
  const [real, setReal] = useState(null);

  const refresh = useCallback(() => api.get("/portal/real").then((r) => setReal(r.data)).catch(() => {}), []);
  useEffect(() => {
    setReal(null);
    if (admin) refresh();
  }, [admin, refresh]);

  // Shown at once, and put back if it couldn't be saved
  const mark = async (id, on) => {
    const put = (yes) => setReal((ids) => ids && [...ids.filter((x) => x !== id), ...(yes ? [id] : [])]);
    put(on);
    try {
      await api.patch(`/portal/products/${id}`, { real: on });
    } catch (e) {
      put(!on);
      toast.error(errMsg(e));
    }
  };

  return <RealCtx.Provider value={{ real: admin ? real : null, mark, refresh }}>{children}</RealCtx.Provider>;
}

export const useReal = () => useContext(RealCtx);

// Whether a piece can be bought: only the real ones. An admin's own mark counts at once; anyone else goes by
// what the server says is on sale, and it has the last word at the checkout.
export function useForSale(p) {
  const { real } = useReal();
  return real ? real.includes(p?.id) : p?.for_sale !== false;
}
