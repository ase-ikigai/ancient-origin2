import { useState } from "react";
import { toast } from "sonner";
import { Pencil, Plus } from "lucide-react";
import { errMsg, img } from "@/lib/api";

// Every item in the store, ticked if it belongs here. An item is created once; ticking it files that
// same item here, and unticking takes it out, without making another copy of it.
export function ItemChecklist({ id, title, products, isHere, elsewhere, onTick, onNew, onEdit }) {
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState("");
  const live = products.filter((p) => p.status !== "pending" && p.status !== "rejected");
  // Those filed here when it opened come first, and stay put while ticking so rows never jump
  const [first] = useState(() => new Set(live.filter(isHere).map((p) => p.id)));
  const shown = live
    .filter((p) => p.name.toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a, b) => first.has(b.id) - first.has(a.id) || a.name.localeCompare(b.name));

  const tick = async (p, on) => {
    setBusy(p.id);
    try {
      await onTick(p, on);
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy("");
    }
  };

  return (
    <div data-testid={`${id}-items`}>
      <p className="font-display text-[24px] text-ao-accent">{title}</p>
      {live.length === 0 ? <p className="mt-2 text-[16px] text-ao-muted">There are no items in the store yet.</p> : (
        <>
          <p className="mt-1 text-[16px] text-ao-muted">Tick the items that belong here. It's the same item everywhere, so you never have to create it twice.</p>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find an item" aria-label="Find an item" className="mt-3 h-10 w-full rounded-md border border-ao-line bg-ao-sunk px-3 text-[17px] outline-none focus:border-ao-accent/70" data-testid={`${id}-find`} />
          <ul className="mt-2 max-h-[340px] overflow-y-auto scrollbar-thin divide-y divide-ao-line border border-ao-line">
            {shown.map((p) => (
              <li key={p.id} className="flex items-center gap-2 px-3 py-2">
                <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
                  <input type="checkbox" checked={isHere(p)} disabled={busy === p.id} onChange={(e) => tick(p, e.target.checked)} className="h-5 w-5 shrink-0 accent-[rgb(var(--ao-btn))]" data-testid={`${id}-tick-${p.id}`} />
                  <img src={img(p.image_url)} alt="" className="h-10 w-10 shrink-0 object-contain bg-ao-well" />
                  <span className="min-w-0">
                    <span className="block truncate text-[17px] font-semibold">{p.name}</span>
                    {!isHere(p) && elsewhere(p) && <span className="block truncate text-[15px] text-ao-muted">Now in {elsewhere(p)}</span>}
                  </span>
                </label>
                <button onClick={() => onEdit(p)} className="p-1.5 text-ao-muted hover:text-ao-accent" aria-label={`Edit ${p.name}`} data-testid={`${id}-edit-item-${p.id}`}><Pencil className="h-4 w-4" /></button>
              </li>
            ))}
            {shown.length === 0 && <li className="px-3 py-3 text-[16px] text-ao-muted">No item has that name.</li>}
          </ul>
        </>
      )}
      <button onClick={onNew} className="bq-ghost mt-3 !h-10 !px-3.5 !text-[16px]" data-testid={`${id}-add-item`}><Plus className="h-4 w-4" /> Create a new item</button>
    </div>
  );
}
