import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Pencil, Search, Trash2, Upload } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { useCategories } from "@/context/CategoriesContext";
import { useAdmins } from "@/components/admin/AdminAccounts";
import { CategoryPicker } from "@/components/admin/CategoryPicker";
import { AddInline } from "@/components/admin/Suggestions";
import { api, errMsg, img, inr, place } from "@/lib/api";

const field = "h-10 w-full rounded-md border border-ao-line bg-ao-sunk px-3 text-[14px] text-ao-ink placeholder:text-ao-faint outline-none focus:border-ao-accent/70";
const label = "block text-[12px] text-ao-muted mb-1.5";
const margin = (p) => (p.cost_price != null && p.price ? Math.round(((p.sale_price || p.price) - p.cost_price) / (p.sale_price || p.price) * 100) : null);

export function Inventory({ products, reload, edit }) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [stock, setStock] = useState("");
  const { subtree, label } = useCategories();
  const live = products.filter((p) => p.status !== "pending" && p.status !== "rejected");
  const demo = products.filter((p) => p.demo).length;

  const shown = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return live.filter((p) =>
      (!cat || subtree(cat).includes(p.category_id)) &&
      (!stock || (stock === "in" ? p.in_stock : !p.in_stock)) &&
      words.every((w) => [p.name, p.sku, p.origin, p.state, p.created_by_name].join(" ").toLowerCase().includes(w)));
  }, [live, q, cat, stock, subtree]);

  const toggleStock = async (p, v) => {
    try {
      await api.patch(`/portal/products/${p.id}`, { in_stock: v });
      reload();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };
  const remove = async (p) => {
    if (!window.confirm(`Delete "${p.name}" for good? It disappears from the store straight away.`)) return;
    try {
      await api.delete(`/portal/products/${p.id}`);
      toast.success(`Deleted ${p.name}`);
      reload();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };
  const demoAction = async (add) => {
    if (!add && !window.confirm(`Remove all ${demo} demo items from the store?`)) return;
    try {
      const { data } = add ? await api.post("/admin/demo") : await api.delete("/admin/demo");
      toast.success(add ? `Added ${data.added} demo items` : `Removed ${data.removed} demo items`);
      reload();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  return (
    <div data-testid="products-table">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[40px] leading-none">Inventory</h1>
          <p className="text-[14px] text-ao-muted mt-3">{live.length} items in the store, {live.filter((p) => !p.in_stock).length} out of stock</p>
        </div>
        <button onClick={() => edit("new")} className="bq-btn" data-testid="add-product-button">Add an item</button>
      </div>

      {demo > 0 ? (
        <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md border border-dashed border-ao-line-strong px-4 py-3 text-[13px] text-ao-ink-2" data-testid="demo-banner">
          <span className="flex-1 min-w-[220px]">{demo} demo items are showing in the store so you can see how it looks. Remove them before you launch.</span>
          <button onClick={() => demoAction(false)} className="text-ao-accent underline underline-offset-4" data-testid="demo-remove">Remove demo items</button>
        </div>
      ) : (
        <button onClick={() => demoAction(true)} className="mt-4 text-[13px] text-ao-faint hover:text-ao-accent underline underline-offset-4" data-testid="demo-add">Add demo items</button>
      )}

      <div className="mt-6 grid grid-cols-2 sm:grid-cols-[1fr_180px_160px] gap-3">
        <div className="relative col-span-2 sm:col-span-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ao-faint" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, SKU, region, state or maker" className={`${field} pl-9`} aria-label="Search inventory" data-testid="inventory-search" />
        </div>
        <CategoryPicker value={cat} onChange={setCat} empty="All categories" className={field} aria-label="Category" />
        <select value={stock} onChange={(e) => setStock(e.target.value)} className={field} aria-label="Stock">
          <option value="">Any stock</option>
          <option value="in">In stock</option>
          <option value="out">Out of stock</option>
        </select>
      </div>

      {shown.length === 0 ? (
        <p className="py-12 text-[15px] text-ao-muted">{live.length ? "Nothing matches. Clear the search or filters to see every item." : "No items yet. Add your first one to open the store."}</p>
      ) : (
        <>
          <div className="hidden md:block mt-5 overflow-x-auto">
            <table className="w-full text-[14px]">
              <thead>
                <tr className="text-left text-[12px] text-ao-accent bg-ao-well">
                  {["Item", "Product name", "SKU", "Category", "Maker", "Price", "Cost", "Margin", "In stock", ""].map((h, i) => <th key={i} className={`font-semibold px-3 py-3 whitespace-nowrap ${["Price", "Cost", "Margin"].includes(h) ? "text-right" : ""}`}>{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {shown.map((p) => {
                  const m = margin(p);
                  return (
                    <tr key={p.id} className="border-b border-ao-line hover:bg-ao-ink/[0.025]" data-testid={`product-row-${p.id}`}>
                      <td className="px-3 py-2.5"><img src={img(p.image_url)} alt="" className="h-11 w-11 rounded object-cover bg-ao-well" /></td>
                      <td className="px-3 py-2.5">
                        <button onClick={() => edit(p.id)} className="text-left hover:text-ao-accent">{p.name}</button>
                        {p.demo && <span className="ml-2 text-[11px] text-ao-faint">demo</span>}
                        <p className="text-[12px] text-ao-faint">{place(p) || "No region"}</p>
                      </td>
                      <td className="px-3 py-2.5 text-ao-muted tabular-nums">{p.sku || "–"}</td>
                      <td className="px-3 py-2.5 text-ao-muted max-w-[200px] truncate" title={label(p.category_id)}>{p.category_id ? label(p.category_id).split(" › ").pop() : "–"}</td>
                      <td className="px-3 py-2.5 text-ao-muted">{p.created_by_name || "–"}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{p.sale_price ? <><span className="text-ao-accent">{inr(p.sale_price)}</span><br /><span className="text-[12px] text-ao-faint line-through">{inr(p.price)}</span></> : inr(p.price)}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-ao-muted">{p.cost_price != null ? inr(p.cost_price) : "–"}</td>
                      <td className={`px-3 py-2.5 text-right tabular-nums ${m != null && m < 20 ? "text-ao-alert" : "text-ao-muted"}`}>{m != null ? `${m}%` : "–"}</td>
                      <td className="px-3 py-2.5"><Switch checked={p.in_stock} onCheckedChange={(v) => toggleStock(p, v)} aria-label={`${p.name} in stock`} data-testid={`stock-toggle-${p.id}`} /></td>
                      <td className="px-2 py-2.5 whitespace-nowrap text-right">
                        <button onClick={() => edit(p.id)} className="p-2 text-ao-muted hover:text-ao-accent" aria-label={`Edit ${p.name}`} data-testid={`edit-product-${p.id}`}><Pencil className="h-4 w-4" /></button>
                        <button onClick={() => remove(p)} className="p-2 text-ao-muted hover:text-ao-alert" aria-label={`Delete ${p.name}`} data-testid={`delete-product-${p.id}`}><Trash2 className="h-4 w-4" /></button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <ul className="md:hidden mt-4">
            {shown.map((p) => (
              <li key={p.id} className="flex gap-4 border-b border-ao-line py-4">
                <img src={img(p.image_url)} alt="" className="h-16 w-16 rounded-md object-cover bg-ao-well" />
                <button onClick={() => edit(p.id)} className="flex-1 min-w-0 text-left">
                  <p className="font-display text-[24px] leading-tight truncate">{p.name}</p>
                  <p className="text-[12px] text-ao-muted">{[p.sku, p.category_id && label(p.category_id).split(" › ").pop()].filter(Boolean).join(", ")}</p>
                  <p className="text-[13px] text-ao-accent">{inr(p.sale_price || p.price)}{p.cost_price != null ? <span className="text-ao-muted">, cost {inr(p.cost_price)}</span> : null}</p>
                </button>
                <Switch checked={p.in_stock} onCheckedChange={(v) => toggleStock(p, v)} aria-label={`${p.name} in stock`} />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

const EMPTY = { sku: "", name: "", category_id: "", origin: "", state: "", price: "", sale_price: "", cost_price: "", description: "", image_url: "", is_new: true, in_stock: true };

export function ItemForm({ initial, done, category = "", stateId = "" }) {
  const [f, setF] = useState(() => (initial ? { ...EMPTY, ...initial, sale_price: initial.sale_price ?? "", cost_price: initial.cost_price ?? "", category_id: initial.category_id || "" } : { ...EMPTY, category_id: category }));
  const [regions, setRegions] = useState([]);
  const [states, setStates] = useState([]);
  const { reload: reloadCategories } = useCategories();
  const [under, setUnder] = useState("");
  const { admins, me } = useAdmins();
  // Only whoever is paid for an item, or the main admin, can change who that is
  const mayGive = !initial || me?.main || initial.payee_id === me?.id;
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);
  const ch = (k) => (e) => setF({ ...f, [k]: e.target.value });

  useEffect(() => {
    api.get("/portal/origins").then((r) => setRegions(r.data)).catch(() => {});
    api.get("/states").then((r) => {
      setStates(r.data.map((s) => s.name));
      // Opened from a state in the States section: a new item starts filed under it
      const pre = !initial && r.data.find((s) => s.id === stateId);
      if (pre) setF((x) => ({ ...x, state: pre.name }));
    }).catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // A category or state that isn't there yet, added without leaving the item and chosen for it
  const addCategory = async (name) => {
    const { data } = await api.post("/admin/categories", { name, parent_id: under || null });
    await reloadCategories();
    setF((x) => ({ ...x, category_id: data.id }));
    setUnder("");
    toast.success(`Added ${data.name}`);
  };
  const addState = async (name) => {
    const { data } = await api.post("/admin/states", { name });
    setStates((s) => [...s, data.name].sort((a, b) => a.localeCompare(b)));
    setF((x) => ({ ...x, state: data.name }));
    toast.success(`Added ${data.name}`);
  };

  const price = Number(f.sale_price || f.price) || 0;
  const cost = f.cost_price === "" ? null : Number(f.cost_price);
  const m = cost != null && price ? Math.round(((price - cost) / price) * 100) : null;

  const upload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    setUploading(true);
    try {
      const { data } = await api.post("/upload", fd, { headers: { "Content-Type": "multipart/form-data" } });
      setF((p) => ({ ...p, image_url: data.url }));
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setUploading(false);
    }
  };

  const save = async (e) => {
    e.preventDefault();
    if (f.sale_price !== "" && Number(f.sale_price) >= Number(f.price)) return toast.error("The sale price has to be lower than the price.");
    const body = { ...f, price: Number(f.price), sale_price: f.sale_price === "" ? null : Number(f.sale_price), cost_price: cost, category_id: f.category_id || null };
    setBusy(true);
    try {
      if (initial) {
        const { id, status, created_at, created_by, created_by_name, demo, category, ...rest } = body;
        await api.patch(`/portal/products/${initial.id}`, { ...rest, clear_sale: body.sale_price === null, clear_cost: body.cost_price === null, clear_category: !body.category_id });
      } else {
        await api.post("/portal/products", body);
      }
      toast.success(initial ? `Saved ${f.name}` : `${f.name} is in the store`);
      done(true);
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  const Section = ({ title, children }) => (
    <fieldset className="border-t border-ao-line pt-6 mt-8 first:mt-6">
      <legend className="sr-only">{title}</legend>
      <p className="font-display text-[24px] text-ao-accent mb-4">{title}</p>
      <div className="grid sm:grid-cols-3 gap-4">{children}</div>
    </fieldset>
  );

  return (
    <form onSubmit={save} data-testid="product-form-dialog">
      <h1 className="font-display text-[40px] leading-none">{initial ? `Edit ${initial.name}` : "Add an item"}</h1>
      {Section({ title: "Product details", children: (
        <>
          <div><label className={label} htmlFor="sku">SKU or barcode</label><input id="sku" value={f.sku} onChange={ch("sku")} placeholder="AO-1013" className={field} /></div>
          <div><label className={label} htmlFor="name">Product name</label><input id="name" required minLength={2} value={f.name} onChange={ch("name")} className={field} data-testid="product-form-name" /></div>
          <div><label className={label} htmlFor="cat">Category</label>
            <CategoryPicker id="cat" value={f.category_id} onChange={(v) => setF({ ...f, category_id: v })} empty="Choose a category" className={field} data-testid="product-form-category" />
            <AddInline id="new-category" what="category" placeholder="e.g. Terracotta" onAdd={addCategory}>
              <CategoryPicker value={under} onChange={setUnder} empty="At the top level" className={field} aria-label="Put it inside" data-testid="new-category-under" />
            </AddInline>
          </div>
          <div><label className={label} htmlFor="origin">Region, optional</label>
            <input id="origin" list="regions" value={f.origin} onChange={ch("origin")} placeholder="Choose or type a new one" className={field} data-testid="product-form-origin" />
            <datalist id="regions">{regions.map((r) => <option key={r} value={r} />)}</datalist>
          </div>
          <div><label className={label} htmlFor="state">State</label>
            <select id="state" value={f.state || ""} onChange={ch("state")} className={field} data-testid="product-form-state">
              <option value="">No state</option>
              {states.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <AddInline id="new-state" what="state" placeholder="e.g. Gujarat" onAdd={addState} />
          </div>
        </>
      ) })}
      {Section({ title: "Pricing", children: (
        <>
          <div><label className={label} htmlFor="price">Price (₹)</label><input id="price" required type="number" min="1" step="any" value={f.price} onChange={ch("price")} className={field} data-testid="product-form-price" /></div>
          <div><label className={label} htmlFor="sale">Sale price (₹), optional</label><input id="sale" type="number" min="1" step="any" value={f.sale_price} onChange={ch("sale_price")} className={field} data-testid="product-form-sale-price" /></div>
          <div><label className={label} htmlFor="cost">Cost to source (₹), only you see this</label><input id="cost" type="number" min="0" step="any" value={f.cost_price} onChange={ch("cost_price")} className={field} data-testid="product-form-cost" /></div>
          {admins.length > 1 && (
            <div><label className={label} htmlFor="payee">Payment goes to</label>
              <select id="payee" value={f.payee_id || me?.id || ""} onChange={ch("payee_id")} disabled={!mayGive} className={`${field} disabled:opacity-60`} data-testid="product-form-payee">
                {admins.map((a) => <option key={a.id} value={a.id}>{a.name}{a.me ? " (you)" : ""}</option>)}
              </select>
            </div>
          )}
          <p className="sm:col-span-3 text-[13px] text-ao-muted -mt-1" aria-live="polite">
            {m == null ? "Add the cost to see your margin and include this item in gross profit reports." : <>Margin at {inr(price)}: <span className={m < 20 ? "text-ao-alert" : "text-ao-accent-soft"}>{inr(price - cost)} ({m}%)</span></>}
          </p>
        </>
      ) })}
      {Section({ title: "Listing", children: (
        <>
          <div className="sm:row-span-2 max-w-[260px]">
            <span className={label}>Photograph</span>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={upload} />
            <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading} className="w-full aspect-square rounded-md border border-dashed border-ao-line-strong bg-ao-sunk overflow-hidden grid place-items-center text-[13px] text-ao-muted hover:border-ao-accent/70" data-testid="product-form-upload-btn">
              {f.image_url ? <img src={img(f.image_url)} alt="" className="h-full w-full object-cover" data-testid="product-form-preview" /> : <span className="flex flex-col items-center gap-2"><Upload className="h-5 w-5" />{uploading ? "Uploading…" : "Upload a photo"}</span>}
            </button>
            {f.image_url && <button type="button" onClick={() => fileRef.current?.click()} className="mt-2 text-[13px] text-ao-accent underline underline-offset-4">{uploading ? "Uploading…" : "Replace photo"}</button>}
          </div>
          <div className="sm:col-span-2"><label className={label} htmlFor="desc">Description</label><textarea id="desc" rows={5} value={f.description} onChange={ch("description")} placeholder="What it's made of, how it's made, its size" className={`${field} h-auto py-2.5`} data-testid="product-form-description" /></div>
          <div className="sm:col-span-2 flex flex-wrap gap-x-8 gap-y-3 text-[14px]">
            <label className="flex items-center gap-3"><Switch checked={f.is_new} onCheckedChange={(v) => setF({ ...f, is_new: v })} data-testid="product-form-is-new" /> Show under new arrivals</label>
            <label className="flex items-center gap-3"><Switch checked={f.in_stock} onCheckedChange={(v) => setF({ ...f, in_stock: v })} /> In stock</label>
          </div>
        </>
      ) })}
      <div className="flex gap-3 mt-10">
        <button disabled={busy || uploading} className="bq-btn min-w-[160px]" data-testid="product-form-submit">{busy ? "Saving…" : initial ? "Save changes" : "Add to store"}</button>
        <button type="button" onClick={() => done(false)} className="bq-ghost">Cancel</button>
      </div>
    </form>
  );
}
