import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useCategories } from "@/context/CategoriesContext";
import { SHOWN } from "@/components/site/CategoryBar";
import { api, errMsg } from "@/lib/api";

// The order of the categories in the shop's top menu, which has room for only a few. Until an admin gives one
// a place, those that sell and score best come first.
export function TopMenuOrder() {
  const { roots, reload } = useCategories();
  const [menu, setMenu] = useState(null);
  const [busy, setBusy] = useState(false);
  // Looked up again whenever a top-level category is added, renamed or taken out
  const names = roots.map((r) => r.name).join("|");
  useEffect(() => {
    api.get("/admin/top-menu").then((r) => setMenu(r.data)).catch(() => {});
  }, [names]);
  if (!menu?.places.length) return null;

  const save = async (order, done) => {
    setBusy(true);
    try {
      const { data } = await api.put("/admin/top-menu", { order });
      setMenu(data);
      toast.success(done);
      await reload();
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  };
  const put = (c, at) => {
    const ids = menu.places.map((x) => x.id).filter((id) => id !== c.id);
    ids.splice(at, 0, c.id);
    save(ids, `${c.name} is number ${at + 1} now`);
  };

  return (
    <section className="mt-10" aria-labelledby="top-menu-title" data-testid="top-menu">
      <h2 id="top-menu-title" className="font-display text-[26px]">Order in the top menu</h2>
      <p className="mt-1 max-w-[64ch] text-[16px] text-ao-muted">The top menu shows as many as fit, {SHOWN} at most. The rest are under All categories. Give a category a number to move it there.</p>
      <p className="mt-2 text-[16px] text-ao-ink" data-testid="top-menu-by">
        {menu.own ? <>This is your own order. <button disabled={busy} onClick={() => save([], "Best sellers and best scores come first again")} className="text-ao-accent underline underline-offset-4 disabled:opacity-50" data-testid="top-menu-auto">Order by sales and score instead</button></> : "Ordered by sales, then score. Move one and the order is yours."}
      </p>
      <ol className="mt-4 rounded-md border border-ao-line px-3" data-testid="top-menu-list">
        {menu.places.map((c, i) => (
          <li key={c.id} className="flex items-center gap-3 border-b border-ao-line py-2 last:border-0">
            <select value={i} disabled={busy} onChange={(e) => put(c, Number(e.target.value))} aria-label={`Place of ${c.name}`} className="h-10 w-[68px] shrink-0 rounded-md border border-ao-line bg-ao-sunk px-2 text-[16px] tabular-nums text-ao-ink outline-none focus:border-ao-accent/70" data-testid={`place-${c.id}`}>
              {menu.places.map((x, n) => <option key={x.id} value={n}>{n + 1}</option>)}
            </select>
            <span className="min-w-0 flex-1 text-[16px] text-ao-ink">{c.name}<span className="block text-[14px] text-ao-muted">{c.pieces} {c.pieces === 1 ? "piece" : "pieces"}, {c.sold} sold{c.score > 0 && `, scores ${c.score} out of 100`}</span></span>
          </li>
        ))}
      </ol>
    </section>
  );
}
