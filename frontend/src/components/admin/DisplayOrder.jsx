import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useCategories } from "@/context/CategoriesContext";
import { SHOWN } from "@/components/site/CategoryBar";
import { api, errMsg } from "@/lib/api";

// The sequence of the top-level categories everywhere in the shop: the top menu, which has the first six, the
// shop page and the side menu. Until an admin chooses, those that sell and score best come first.
export function DisplayOrder() {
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
  // The one chosen takes the place, and the one that was there takes its place in turn
  const put = (at, id) => {
    const ids = menu.places.map((c) => c.id);
    const from = ids.indexOf(id);
    [ids[at], ids[from]] = [ids[from], ids[at]];
    save(ids, `${menu.places[from].name} is number ${at + 1} now`);
  };

  return (
    <section className="mt-10" aria-labelledby="top-menu-title" data-testid="top-menu">
      <h2 id="top-menu-title" className="font-display text-[26px]">Display order</h2>
      <p className="mt-1 max-w-[64ch] text-[16px] text-ao-muted">Choose a category for each number, and the two swap places. The shop page and the Menu button at the top left show all of them in this order. Numbers 1 to {SHOWN} are also in the row across the top, followed by New arrivals, All categories and Special requests.</p>
      <p className="mt-2 text-[16px] text-ao-ink" data-testid="top-menu-by">
        {menu.own ? <>This is your own order. <button disabled={busy} onClick={() => save([], "Best sellers and best scores come first again")} className="text-ao-accent underline underline-offset-4 disabled:opacity-50" data-testid="top-menu-auto">Order by sales and score instead</button></> : "Ordered by sales, then score. Change one and the order is yours."}
      </p>
      <ol className="mt-4 grid max-w-[900px] gap-x-8 gap-y-4 sm:grid-cols-2" data-testid="top-menu-list">
        {menu.places.map((c, i) => (
          <li key={i} className="flex items-start gap-3">
            <span aria-hidden className="grid h-10 w-7 shrink-0 place-items-center font-display text-[24px] text-ao-accent">{i + 1}</span>
            <div className="min-w-0 flex-1">
              <select value={c.id} disabled={busy} onChange={(e) => put(i, e.target.value)} aria-label={`Category in place ${i + 1}`} className="h-10 w-full rounded-md border border-ao-line bg-ao-sunk px-2 text-[16px] text-ao-ink outline-none focus:border-ao-accent/70" data-testid={`place-${i + 1}`}>
                {menu.places.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
              </select>
              <p className="mt-1 text-[14px] text-ao-muted">{c.pieces} {c.pieces === 1 ? "piece" : "pieces"}, {c.sold} sold{c.score > 0 && `, scores ${c.score} out of 100`}{i < SHOWN && <span className="text-ao-accent">. In the top row</span>}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
