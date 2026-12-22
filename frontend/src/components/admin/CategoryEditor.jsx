import { useEffect, useState } from "react";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowDown, ArrowUp, ChevronRight, Pencil, Plus } from "lucide-react";
import { useCategories } from "@/context/CategoriesContext";
import { CategoryPicker } from "@/components/admin/CategoryPicker";
import { SuggestionPicker, useSuggestions } from "@/components/admin/Suggestions";
import { api, errMsg, img, inr } from "@/lib/api";

const field = "h-10 w-full rounded-md border border-ao-line bg-ao-sunk px-3 text-[14px] text-ao-ink placeholder:text-ao-faint outline-none focus:border-ao-accent/70";

function Node({ n, depth, sel, setSel, open, toggle }) {
  const isOpen = open.has(n.id);
  const on = sel === n.id;
  return (
    <li>
      <div className={`group flex items-center rounded-md ${on ? "bg-ao-hilite" : "hover:bg-ao-ink/[0.03]"}`} style={{ paddingLeft: depth * 18 }}>
        {n.children.length > 0 ? (
          <button onClick={() => toggle(n.id)} aria-expanded={isOpen} aria-label={`${isOpen ? "Collapse" : "Expand"} ${n.name}`} className="h-9 w-8 grid place-items-center text-ao-muted" data-testid={`cat-toggle-${n.id}`}>
            <ChevronRight className={`h-4 w-4 transition-transform duration-200 ${isOpen ? "rotate-90" : ""}`} />
          </button>
        ) : <span className="w-8" />}
        <button onClick={() => setSel(n.id)} className={`flex-1 min-w-0 text-left py-2 pr-3 truncate text-[14px] ${on ? "text-ao-accent" : depth === 0 ? "text-ao-ink" : "text-ao-ink-2"}`} data-testid={`cat-${n.id}`}>
          {n.name}
          <span className="ml-2 text-[12px] text-ao-faint tabular-nums">{n.total || ""}</span>
        </button>
      </div>
      {isOpen && n.children.length > 0 && (
        <ul>{n.children.map((k) => <Node key={k.id} n={k} depth={depth + 1} sel={sel} setSel={setSel} open={open} toggle={toggle} />)}</ul>
      )}
    </li>
  );
}

// The pieces filed directly in this category, and the two ways to put more in it: a new item
// (the item form opens with this category already chosen) or one that's already in the store.
function ItemsHere({ n, products, reloadProducts, go }) {
  const { reload, label } = useCategories();
  const [pick, setPick] = useState("");
  const [busy, setBusy] = useState(false);
  const live = products.filter((p) => p.status !== "pending" && p.status !== "rejected");
  const here = live.filter((p) => p.category_id === n.id);
  const others = live.filter((p) => p.category_id !== n.id).sort((a, b) => a.name.localeCompare(b.name));

  const fileHere = async (e) => {
    e.preventDefault();
    const p = live.find((x) => x.id === pick);
    setBusy(true);
    try {
      await api.patch(`/portal/products/${p.id}`, { category_id: n.id });
      toast.success(`Moved ${p.name} to ${n.name}`);
      setPick("");
      await Promise.all([reloadProducts(), reload()]);
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div data-testid="cat-items">
      <div className="flex items-center justify-between gap-3">
        <p className="font-display text-[24px] text-ao-accent">Items in {n.name}</p>
        <button onClick={() => go("inventory", { item: "new", category: n.id })} className="bq-btn !h-9 !px-3.5 !text-[13px] shrink-0" data-testid="cat-add-item"><Plus className="h-4 w-4" /> Add a new item here</button>
      </div>
      {here.length === 0 ? (
        <p className="text-[13px] text-ao-muted mt-3">Nothing filed here yet.</p>
      ) : (
        <ul className="mt-3 divide-y divide-ao-line rounded-md border border-ao-line" data-testid="cat-item-list">
          {here.map((p) => (
            <li key={p.id} className="flex items-center gap-3 px-3 py-2">
              <img src={img(p.image_url)} alt="" className="h-9 w-9 rounded object-cover bg-ao-well" />
              <span className="flex-1 min-w-0 truncate text-[14px]">{p.name}</span>
              <span className="text-[12px] text-ao-muted tabular-nums">{inr(p.sale_price || p.price)}</span>
              <button onClick={() => go("inventory", { item: p.id, category: n.id })} className="p-1.5 text-ao-muted hover:text-ao-accent" aria-label={`Edit ${p.name}`} data-testid={`cat-edit-item-${p.id}`}><Pencil className="h-4 w-4" /></button>
            </li>
          ))}
        </ul>
      )}
      {others.length > 0 && (
        <form onSubmit={fileHere} className="flex gap-2 mt-3">
          <label className="sr-only" htmlFor="cat-move-item">Move an existing item here</label>
          <select id="cat-move-item" value={pick} onChange={(e) => setPick(e.target.value)} className={field} data-testid="cat-move-item">
            <option value="">Move an existing item here</option>
            {others.map((p) => <option key={p.id} value={p.id}>{p.name}{p.category_id ? ` (now in ${label(p.category_id).split(" › ").pop()})` : ""}</option>)}
          </select>
          <button disabled={busy || !pick} className="bq-ghost !h-10 shrink-0" data-testid="cat-move-item-submit">Move here</button>
        </form>
      )}
    </div>
  );
}

function Detail({ n, done, select, reveal, products, reloadProducts, go }) {
  const { byId, path, subtree, reload } = useCategories();
  const [name, setName] = useState(n.name);
  const [parent, setParent] = useState(n.parent_id || "");
  const [child, setChild] = useState("");
  const [busy, setBusy] = useState(false);

  const run = async (fn, ok, after) => {
    setBusy(true);
    try {
      const { data } = await fn();
      toast.success(ok);
      await reload();
      after?.(data);
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  const crumbs = path(n.id).slice(0, -1).map((x) => x.name).join(" › ");
  return (
    <div className="rounded-md border border-ao-line bg-ao-raised p-5 sm:p-6 space-y-7" data-testid="category-detail">
      <div>
        {crumbs && <p className="text-[12px] text-ao-muted">{crumbs}</p>}
        <h2 className="font-display text-[30px] leading-tight mt-1">{n.name}</h2>
        <p className="text-[13px] text-ao-muted mt-1">
          {n.total === 0 ? "No pieces yet" : `${n.total} ${n.total === 1 ? "piece" : "pieces"}${n.total !== n.count ? `, ${n.count} filed here directly` : ""}`}
          {n.children.length > 0 && `. ${n.children.length} ${n.children.length === 1 ? "subcategory" : "subcategories"}`}
        </p>
      </div>

      {go && <ItemsHere n={n} products={products} reloadProducts={reloadProducts} go={go} />}

      <form onSubmit={(e) => { e.preventDefault(); run(() => api.patch(`/admin/categories/${n.id}`, { name }), `Renamed to ${name.trim()}`); }} className="flex gap-2">
        <label className="sr-only" htmlFor="cat-name">Name</label>
        <input id="cat-name" value={name} onChange={(e) => setName(e.target.value)} required className={field} data-testid="cat-name" />
        <button disabled={busy || !name.trim() || name.trim() === n.name} className="bq-ghost !h-10 shrink-0" data-testid="cat-rename">Rename</button>
      </form>

      <div>
        <p className="font-display text-[24px] text-ao-accent">Place in the tree</p>
        <div className="flex gap-2 mt-3">
          <CategoryPicker value={parent} onChange={setParent} empty="Top level" exclude={subtree(n.id)} className={field} aria-label="Sits under" data-testid="cat-parent" />
          <button disabled={busy || parent === (n.parent_id || "")} onClick={() => run(() => api.patch(`/admin/categories/${n.id}`, parent ? { parent_id: parent } : { to_top: true }), parent ? `Moved under ${byId[parent].name}` : "Moved to the top level", () => reveal(parent))} className="bq-ghost !h-10 shrink-0" data-testid="cat-move">Move</button>
        </div>
        <div className="flex gap-2 mt-3">
          {["up", "down"].map((d) => (
            <button key={d} disabled={busy} onClick={() => run(() => api.post(`/admin/categories/${n.id}/move`, { direction: d }), d === "up" ? "Moved earlier" : "Moved later")} className="bq-ghost !h-9 !px-3 !text-[13px]" aria-label={`Move ${n.name} ${d === "up" ? "earlier" : "later"} in the list`} data-testid={`cat-${d}`}>
              {d === "up" ? <ArrowUp className="h-4 w-4" /> : <ArrowDown className="h-4 w-4" />} {d === "up" ? "Earlier" : "Later"}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={(e) => { e.preventDefault(); run(() => api.post("/admin/categories", { name: child, parent_id: n.id }), `Added ${child.trim()} under ${n.name}`, () => { setChild(""); reveal(n.id); }); }}>
        <p className="font-display text-[24px] text-ao-accent">Add a subcategory</p>
        <div className="flex gap-2 mt-3">
          <label className="sr-only" htmlFor="cat-child">Subcategory name</label>
          <input id="cat-child" value={child} onChange={(e) => setChild(e.target.value)} placeholder={`Inside ${n.name}`} className={field} data-testid="cat-child" />
          <button disabled={busy || !child.trim()} className="bq-btn !h-10 shrink-0" data-testid="cat-add-child"><Plus className="h-4 w-4" /> Add</button>
        </div>
      </form>

      <div className="border-t border-ao-line pt-5">
        {n.children.length > 0 ? (
          <p className="text-[13px] text-ao-muted">To delete {n.name}, move or delete its subcategories first.</p>
        ) : (
          <button
            disabled={busy}
            onClick={() => {
              const where = n.parent_id ? byId[n.parent_id].name : "no category";
              if (!window.confirm(n.count ? `Delete ${n.name}? Its ${n.count} ${n.count === 1 ? "piece moves" : "pieces move"} to ${where}.` : `Delete ${n.name}?`)) return;
              run(() => api.delete(`/admin/categories/${n.id}`), `Deleted ${n.name}`, () => select(n.parent_id || null));
            }}
            className="text-[14px] text-ao-alert underline underline-offset-4 hover:text-ao-alert"
            data-testid="cat-delete"
          >
            Delete {n.name}
          </button>
        )}
      </div>
      <button onClick={done} className="lg:hidden text-[13px] text-ao-muted underline underline-offset-4">Back to the tree</button>
    </div>
  );
}

export function CategoryEditor({ products = [], reloadProducts, go, selected = null }) {
  const { roots, byId, flat, path, label, loaded, reload } = useCategories();
  const { categories: usual } = useSuggestions();
  const [sel, setSel] = useState(selected);
  // Coming back from an item opened here: that category is chosen and its branch is open
  const [open, setOpen] = useState(() => new Set(selected ? path(selected).map((x) => x.id) : []));
  const [top, setTop] = useState("");
  const [busy, setBusy] = useState(false);
  const toggle = (id) => setOpen((s) => { const x = new Set(s); x.has(id) ? x.delete(id) : x.add(id); return x; });
  // Open every ancestor so a moved or new node is in view
  const reveal = (id) => id && setOpen((s) => new Set([...s, ...path(id).map((x) => x.id)]));
  const node = sel && byId[sel];
  // One just added may sit inside closed branches
  useEffect(() => {
    if (node) reveal(node.parent_id);
  }, [node?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const have = new Set(flat.map((n) => label(n.id).toLowerCase()));
  const offered = usual.map((p) => p.join(" › ")).filter((l) => !have.has(l.toLowerCase()));
  const addUsual = async (l) => {
    const { data } = await api.post("/admin/categories/suggested", { path: l.split(" › ") });
    toast.success(`Added ${data.name}`);
    await reload();
    setSel(data.id);
  };

  const addTop = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post("/admin/categories", { name: top });
      toast.success(`Added ${data.name}`);
      setTop("");
      await reload();
      setSel(data.id);
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div data-testid="category-editor">
      <h1 className="font-display text-[40px] leading-none">Categories</h1>
      <p className="text-[14px] text-ao-muted mt-3 max-w-[64ch]">What shoppers see in the menu and on the shop's arches. Add only the categories you have: pick one from the list or type your own. Choose a category to add items to it, rename it, move it, add types inside it or delete it.</p>
      <div className="mt-8 grid lg:grid-cols-[1fr_400px] gap-8 items-start">
        <div className={node ? "hidden lg:block" : ""}>
          <form onSubmit={addTop} className="flex gap-2 mb-4">
            <label className="sr-only" htmlFor="cat-top">New top-level category</label>
            <input id="cat-top" value={top} onChange={(e) => setTop(e.target.value)} placeholder="New top-level category, e.g. Terracotta" className={field} data-testid="cat-top" />
            <button disabled={busy || !top.trim()} className="bq-btn !h-10 shrink-0" data-testid="cat-add-top"><Plus className="h-4 w-4" /> Add</button>
          </form>
          {loaded && <SuggestionPicker id="cat-usual" label="Or pick a ready-made category" options={offered} onAdd={addUsual} />}
          {!loaded ? <p className="text-ao-muted">Loading categories…</p> : roots.length === 0 ? (
            <p className="text-[15px] text-ao-muted py-6">No categories yet. Add the first one above.</p>
          ) : (
            <ul className="rounded-md border border-ao-line p-2" data-testid="cat-tree">
              {roots.map((n) => <Node key={n.id} n={n} depth={0} sel={sel} setSel={setSel} open={open} toggle={toggle} />)}
            </ul>
          )}
        </div>
        <AnimatePresence mode="wait">
          {node ? (
            <motion.div key={node.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} className="lg:sticky lg:top-24">
              <Detail key={`${node.id}:${node.name}:${node.parent_id}`} n={node} done={() => setSel(null)} select={setSel} reveal={reveal} products={products} reloadProducts={reloadProducts} go={go} />
            </motion.div>
          ) : (
            <p className="hidden lg:block text-[14px] text-ao-muted pt-14">Choose a category on the left to edit it.</p>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
