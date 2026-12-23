import { useEffect, useState } from "react";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowDown, ArrowUp, ChevronRight, Plus } from "lucide-react";
import { useCategories } from "@/context/CategoriesContext";
import { CategoryPicture } from "@/components/admin/CategoryPicture";
import { CategoryPicker } from "@/components/admin/CategoryPicker";
import { ItemChecklist } from "@/components/admin/ItemChecklist";
import { DisplayOrder } from "@/components/admin/DisplayOrder";
import { SuggestionPicker, useSuggestions } from "@/components/admin/Suggestions";
import { api, errMsg } from "@/lib/api";

const field = "h-10 w-full rounded-md border border-ao-line bg-ao-sunk px-3 text-[16px] text-ao-ink placeholder:text-ao-faint outline-none focus:border-ao-accent/70";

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
        <button onClick={() => setSel(n.id)} className={`flex-1 min-w-0 text-left py-2 pr-3 truncate text-[16px] ${on ? "text-ao-accent" : depth === 0 ? "text-ao-ink" : "text-ao-ink-2"}`} data-testid={`cat-${n.id}`}>
          {n.name}
          <span className="ml-2 text-[14px] text-ao-faint tabular-nums">{n.total || ""}</span>
        </button>
      </div>
      {isOpen && n.children.length > 0 && (
        <ul>{n.children.map((k) => <Node key={k.id} n={k} depth={depth + 1} sel={sel} setSel={setSel} open={open} toggle={toggle} />)}</ul>
      )}
    </li>
  );
}

function Detail({ n, done, select, reveal, products, reloadProducts, go }) {
  const { byId, path, subtree, label, reload } = useCategories();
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
        {crumbs && <p className="text-[14px] text-ao-muted">{crumbs}</p>}
        <h2 className="font-display text-[30px] leading-tight mt-1">{n.name}</h2>
        <p className="text-[15px] text-ao-muted mt-1">
          {n.total === 0 ? "No pieces yet" : `${n.total} ${n.total === 1 ? "piece" : "pieces"}${n.total !== n.count ? `, ${n.count} filed here directly` : ""}`}
          {n.children.length > 0 && `. ${n.children.length} ${n.children.length === 1 ? "subcategory" : "subcategories"}`}
        </p>
      </div>

      <CategoryPicture n={n} products={products} busy={busy} save={(image_url) => run(() => api.patch(`/admin/categories/${n.id}`, { image_url }), image_url ? "Picture saved" : "Picture taken off")} />

      {go && (
        <ItemChecklist
          id="cat"
          title={`Items in ${n.name}`}
          products={products}
          isHere={(p) => p.category_id === n.id}
          elsewhere={(p) => p.category_id && label(p.category_id).split(" › ").pop()}
          onTick={async (p, on) => {
            await api.patch(`/portal/products/${p.id}`, on ? { category_id: n.id } : { clear_category: true });
            await Promise.all([reloadProducts(), reload()]);
          }}
          onNew={() => go("inventory", { item: "new", category: n.id })}
          onEdit={(p) => go("inventory", { item: p.id, category: n.id })}
        />
      )}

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
        {n.parent_id && <div className="flex gap-2 mt-3">
          {["up", "down"].map((d) => (
            <button key={d} disabled={busy} onClick={() => run(() => api.post(`/admin/categories/${n.id}/move`, { direction: d }), d === "up" ? "Moved earlier" : "Moved later")} className="bq-ghost !h-9 !px-3 !text-[15px]" aria-label={`Move ${n.name} ${d === "up" ? "earlier" : "later"} in the list`} data-testid={`cat-${d}`}>
              {d === "up" ? <ArrowUp className="h-4 w-4" /> : <ArrowDown className="h-4 w-4" />} {d === "up" ? "Earlier" : "Later"}
            </button>
          ))}
        </div>}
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
          <p className="text-[15px] text-ao-muted">To delete {n.name}, move or delete its subcategories first.</p>
        ) : (
          <button
            disabled={busy}
            onClick={() => {
              const where = n.parent_id ? byId[n.parent_id].name : "no category";
              if (!window.confirm(n.count ? `Delete ${n.name}? Its ${n.count} ${n.count === 1 ? "piece moves" : "pieces move"} to ${where}.` : `Delete ${n.name}?`)) return;
              run(() => api.delete(`/admin/categories/${n.id}`), `Deleted ${n.name}`, () => select(n.parent_id || null));
            }}
            className="text-[16px] text-ao-alert underline underline-offset-4 hover:text-ao-alert"
            data-testid="cat-delete"
          >
            Delete {n.name}
          </button>
        )}
      </div>
      <button onClick={done} className="lg:hidden text-[15px] text-ao-muted underline underline-offset-4">Back to the tree</button>
    </div>
  );
}

// Categories taken out of the shop but kept. Each branch goes back whole, or one kind of it at a time.
function Saved({ saved, putBack, busy }) {
  const [open, setOpen] = useState(null);
  const ids = new Set(saved.map((c) => c.id));
  const tops = saved.filter((c) => !ids.has(c.parent_id));
  const under = (id) => saved.filter((c) => c.parent_id === id).flatMap((c) => [c, ...under(c.id)]);
  if (!tops.length) return null;
  const back = (c, what) => <button disabled={busy} onClick={() => putBack(c)} className="shrink-0 py-1 text-[15px] text-ao-accent underline underline-offset-4 disabled:opacity-50" aria-label={`Put ${c.name} back in the shop`} data-testid={`saved-back-${c.id}`}>{what}</button>;
  return (
    <section className="mt-10" aria-labelledby="saved-title" data-testid="saved-categories">
      <h2 id="saved-title" className="font-display text-[26px]">Saved categories</h2>
      <p className="mt-1 max-w-[64ch] text-[16px] text-ao-muted">These are out of the shop, and nothing in them is lost. Putting one back brings everything inside it. Its items stay hidden until you put them back too, in Inventory under "Hidden and saved".</p>
      <ul className="mt-4 rounded-md border border-ao-line px-3" data-testid="saved-list">
        {tops.map((c) => {
          const kinds = under(c.id);
          const items = [c, ...kinds].reduce((n, x) => n + x.items, 0);
          const shown = open === c.id;
          return (
            <li key={c.id} className="border-b border-ao-line py-2.5 last:border-0">
              <div className="flex items-center gap-2 text-[16px]">
                {kinds.length > 0 ? (
                  <button onClick={() => setOpen(shown ? null : c.id)} aria-expanded={shown} aria-label={`${shown ? "Collapse" : "Expand"} saved ${c.name}`} className="grid h-9 w-8 shrink-0 place-items-center text-ao-muted" data-testid={`saved-toggle-${c.id}`}>
                    <ChevronRight className={`h-4 w-4 transition-transform duration-200 ${shown ? "rotate-90" : ""}`} />
                  </button>
                ) : <span className="w-8 shrink-0" />}
                <span className="min-w-0 flex-1">{c.name}<span className="ml-2 text-[14px] text-ao-muted">{[kinds.length && `${kinds.length} inside`, items && `${items} ${items === 1 ? "item" : "items"}`].filter(Boolean).join(", ")}</span></span>
                {back(c, kinds.length ? "Put all back" : "Put back")}
              </div>
              {shown && (
                <ul className="ao-arrive pb-1 pl-10">
                  {kinds.map((k) => <li key={k.id} className="flex items-center gap-3 py-0.5 text-[15px] text-ao-ink-2"><span className="min-w-0 flex-1">{k.path.slice(c.path.length).join(" › ")}</span>{back(k, "Put back")}</li>)}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </section>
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
  const [saved, setSaved] = useState([]);
  const loadSaved = () => api.get("/admin/categories/saved").then((r) => setSaved(r.data)).catch(() => {});
  useEffect(() => { loadSaved(); }, []);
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

  const putBack = async (c) => {
    setBusy(true);
    try {
      const { data } = await api.post(`/admin/categories/saved/${c.id}/restore`);
      toast.success(`${data.name} is back in the shop`);
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      // Looked up again either way: another admin may have put it back first
      await Promise.all([reload(), loadSaved()]);
      setBusy(false);
    }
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
      <p className="text-[16px] text-ao-muted mt-3 max-w-[64ch]">Shoppers see every category here in the shop menu. One with nothing in it offers to take a request, which is emailed to your support address. Choose a category to pick its picture, tick the items that belong in it, rename it, move it, add types inside it or delete it.</p>
      <DisplayOrder />
      <div className="mt-10 grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-8 items-start">
        <div className={node ? "hidden lg:block" : ""}>
          <form onSubmit={addTop} className="flex gap-2 mb-4">
            <label className="sr-only" htmlFor="cat-top">New top-level category</label>
            <input id="cat-top" value={top} onChange={(e) => setTop(e.target.value)} placeholder="New top-level category, e.g. Terracotta" className={field} data-testid="cat-top" />
            <button disabled={busy || !top.trim()} className="bq-btn !h-10 shrink-0" data-testid="cat-add-top"><Plus className="h-4 w-4" /> Add</button>
          </form>
          {loaded && <SuggestionPicker id="cat-usual" label="Or pick a ready-made category" options={offered} onAdd={addUsual} />}
          {!loaded ? <p className="text-ao-muted">Loading categories…</p> : roots.length === 0 ? (
            <p className="text-[17px] text-ao-muted py-6">No categories yet. Add the first one above.</p>
          ) : (
            <ul className="rounded-md border border-ao-line p-2" data-testid="cat-tree">
              {roots.map((n) => <Node key={n.id} n={n} depth={0} sel={sel} setSel={setSel} open={open} toggle={toggle} />)}
            </ul>
          )}
          <Saved saved={saved} putBack={putBack} busy={busy} />
        </div>
        <AnimatePresence mode="wait">
          {node ? (
            <motion.div key={node.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} className="lg:sticky lg:top-24">
              <Detail key={`${node.id}:${node.name}:${node.parent_id}`} n={node} done={() => setSel(null)} select={setSel} reveal={reveal} products={products} reloadProducts={reloadProducts} go={go} />
            </motion.div>
          ) : (
            <p className="hidden lg:block text-[16px] text-ao-muted pt-14">Choose a category on the left to edit it.</p>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
