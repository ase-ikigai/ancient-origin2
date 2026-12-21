import { useState } from "react";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowDown, ArrowUp, ChevronRight, Plus } from "lucide-react";
import { useCategories } from "@/context/CategoriesContext";
import { CategoryPicker } from "@/components/admin/CategoryPicker";
import { api, errMsg } from "@/lib/api";

const field = "h-10 w-full rounded-md border border-[#4A3226] bg-[#1C100B] px-3 text-[14px] text-[#F3E6D3] placeholder:text-[#8F7A66] outline-none focus:border-[#E9C48C]/70";

function Node({ n, depth, sel, setSel, open, toggle }) {
  const isOpen = open.has(n.id);
  const on = sel === n.id;
  return (
    <li>
      <div className={`group flex items-center rounded-md ${on ? "bg-[#3A2419]" : "hover:bg-white/[0.03]"}`} style={{ paddingLeft: depth * 18 }}>
        {n.children.length > 0 ? (
          <button onClick={() => toggle(n.id)} aria-expanded={isOpen} aria-label={`${isOpen ? "Collapse" : "Expand"} ${n.name}`} className="h-9 w-8 grid place-items-center text-[#BFA58A]" data-testid={`cat-toggle-${n.id}`}>
            <ChevronRight className={`h-4 w-4 transition-transform duration-200 ${isOpen ? "rotate-90" : ""}`} />
          </button>
        ) : <span className="w-8" />}
        <button onClick={() => setSel(n.id)} className={`flex-1 min-w-0 text-left py-2 pr-3 truncate text-[14px] ${on ? "text-[#E9C48C]" : depth === 0 ? "text-[#F3E6D3]" : "text-[#E6D6C0]"}`} data-testid={`cat-${n.id}`}>
          {n.name}
          <span className="ml-2 text-[12px] text-[#8F7A66] tabular-nums">{n.total || ""}</span>
        </button>
      </div>
      {isOpen && n.children.length > 0 && (
        <ul>{n.children.map((k) => <Node key={k.id} n={k} depth={depth + 1} sel={sel} setSel={setSel} open={open} toggle={toggle} />)}</ul>
      )}
    </li>
  );
}

function Detail({ n, done, select, reveal }) {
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
    <div className="rounded-md border border-[#4A3226] bg-[#2B1912] p-5 sm:p-6 space-y-7" data-testid="category-detail">
      <div>
        {crumbs && <p className="text-[12px] text-[#BFA58A]">{crumbs}</p>}
        <h2 className="font-display text-[30px] leading-tight mt-1">{n.name}</h2>
        <p className="text-[13px] text-[#BFA58A] mt-1">
          {n.total === 0 ? "No pieces yet" : `${n.total} ${n.total === 1 ? "piece" : "pieces"}${n.total !== n.count ? `, ${n.count} filed here directly` : ""}`}
          {n.children.length > 0 && `. ${n.children.length} ${n.children.length === 1 ? "subcategory" : "subcategories"}`}
        </p>
      </div>

      <form onSubmit={(e) => { e.preventDefault(); run(() => api.patch(`/admin/categories/${n.id}`, { name }), `Renamed to ${name.trim()}`); }} className="flex gap-2">
        <label className="sr-only" htmlFor="cat-name">Name</label>
        <input id="cat-name" value={name} onChange={(e) => setName(e.target.value)} required className={field} data-testid="cat-name" />
        <button disabled={busy || !name.trim() || name.trim() === n.name} className="bq-ghost !h-10 shrink-0" data-testid="cat-rename">Rename</button>
      </form>

      <div>
        <p className="text-[13px] font-semibold text-[#E9C48C]">Place in the tree</p>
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
        <p className="text-[13px] font-semibold text-[#E9C48C]">Add a subcategory</p>
        <div className="flex gap-2 mt-3">
          <label className="sr-only" htmlFor="cat-child">Subcategory name</label>
          <input id="cat-child" value={child} onChange={(e) => setChild(e.target.value)} placeholder={`Inside ${n.name}`} className={field} data-testid="cat-child" />
          <button disabled={busy || !child.trim()} className="bq-btn !h-10 shrink-0" data-testid="cat-add-child"><Plus className="h-4 w-4" /> Add</button>
        </div>
      </form>

      <div className="border-t border-[#4A3226] pt-5">
        {n.children.length > 0 ? (
          <p className="text-[13px] text-[#BFA58A]">To delete {n.name}, move or delete its subcategories first.</p>
        ) : (
          <button
            disabled={busy}
            onClick={() => {
              const where = n.parent_id ? byId[n.parent_id].name : "no category";
              if (!window.confirm(n.count ? `Delete ${n.name}? Its ${n.count} ${n.count === 1 ? "piece moves" : "pieces move"} to ${where}.` : `Delete ${n.name}?`)) return;
              run(() => api.delete(`/admin/categories/${n.id}`), `Deleted ${n.name}`, () => select(n.parent_id || null));
            }}
            className="text-[14px] text-[#E8B4A2] underline underline-offset-4 hover:text-[#F3C9BA]"
            data-testid="cat-delete"
          >
            Delete {n.name}
          </button>
        )}
      </div>
      <button onClick={done} className="lg:hidden text-[13px] text-[#BFA58A] underline underline-offset-4">Back to the tree</button>
    </div>
  );
}

export function CategoryEditor() {
  const { roots, byId, path, loaded, reload } = useCategories();
  const [sel, setSel] = useState(null);
  const [open, setOpen] = useState(() => new Set());
  const [top, setTop] = useState("");
  const [busy, setBusy] = useState(false);
  const toggle = (id) => setOpen((s) => { const x = new Set(s); x.has(id) ? x.delete(id) : x.add(id); return x; });
  // Open every ancestor so a moved or new node is in view
  const reveal = (id) => id && setOpen((s) => new Set([...s, ...path(id).map((x) => x.id)]));
  const node = sel && byId[sel];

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
      <p className="text-[14px] text-[#BFA58A] mt-3 max-w-[64ch]">What shoppers see in the menu and on the shop's arches. Choose a category to rename it, move it, add types inside it or delete it.</p>
      <div className="mt-8 grid lg:grid-cols-[1fr_400px] gap-8 items-start">
        <div className={node ? "hidden lg:block" : ""}>
          <form onSubmit={addTop} className="flex gap-2 mb-4">
            <label className="sr-only" htmlFor="cat-top">New top-level category</label>
            <input id="cat-top" value={top} onChange={(e) => setTop(e.target.value)} placeholder="New top-level category, e.g. Terracotta" className={field} data-testid="cat-top" />
            <button disabled={busy || !top.trim()} className="bq-btn !h-10 shrink-0" data-testid="cat-add-top"><Plus className="h-4 w-4" /> Add</button>
          </form>
          {!loaded ? <p className="text-[#BFA58A]">Loading categories…</p> : roots.length === 0 ? (
            <p className="text-[15px] text-[#BFA58A] py-6">No categories yet. Add the first one above.</p>
          ) : (
            <ul className="rounded-md border border-[#4A3226] p-2" data-testid="cat-tree">
              {roots.map((n) => <Node key={n.id} n={n} depth={0} sel={sel} setSel={setSel} open={open} toggle={toggle} />)}
            </ul>
          )}
        </div>
        <AnimatePresence mode="wait">
          {node ? (
            <motion.div key={node.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} className="lg:sticky lg:top-24">
              <Detail key={`${node.id}:${node.name}:${node.parent_id}`} n={node} done={() => setSel(null)} select={setSel} reveal={reveal} />
            </motion.div>
          ) : (
            <p className="hidden lg:block text-[14px] text-[#BFA58A] pt-14">Choose a category on the left to edit it.</p>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
