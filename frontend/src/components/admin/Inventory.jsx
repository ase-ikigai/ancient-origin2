import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { ChevronDown, ImageIcon, Pencil, Search, Trash2 } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { useCategories } from "@/context/CategoriesContext";
import { useAdmins } from "@/components/admin/AdminAccounts";
import { CategoryPicker, realCategory } from "@/components/admin/CategoryPicker";
import { DescriptionEditor } from "@/components/admin/DescriptionEditor";
import { MAX_PHOTOS, PhotoPicker } from "@/components/admin/PhotoPicker";
import { HighlightPicker, VideoPicker } from "@/components/admin/ShowOff";
import { AddInline, useSuggestions } from "@/components/admin/Suggestions";
import { api, errMsg, img, inr, place, priceOf, priceText } from "@/lib/api";

const field = "h-10 w-full rounded-md border border-ao-line bg-ao-sunk px-3 text-[16px] text-ao-ink placeholder:text-ao-faint outline-none focus:border-ao-accent/70";
const label = "block text-[14px] text-ao-muted mb-1.5";
const margin = (p) => (p.cost_price != null && p.price ? Math.round(((p.sale_price || p.price) - p.cost_price) / (p.sale_price || p.price) * 100) : null);

const hidden = (p) => p.status === "pending" || p.status === "rejected";
// The two rows of the home page an item can be ticked for
const HOME = [["is_hot", "Hot right now"], ["is_best", "Best-seller"], ["is_deal", "Special deal"]];

// The category an item is in; pressing it chooses another, without opening the item. The long list is
// only drawn for the item being filed, not for every row.
function FileUnder({ p, usual, onFile, className = "" }) {
  const [open, setOpen] = useState(false);
  const { label } = useCategories();
  const now = label(p.category_id) || (p.category_id && hidden(p) ? "A saved category" : "");
  if (open) {
    return <CategoryPicker autoFocus value={p.category_id} usual={usual} onChange={(v) => { setOpen(false); onFile(p, v); }} onBlur={() => setOpen(false)} className={`${field} min-w-[180px]`} aria-label={`Put ${p.name} in a category`} data-testid={`file-pick-${p.id}`} />;
  }
  return (
    <button onClick={() => setOpen(true)} title={now} className={`inline-flex max-w-full items-center gap-1 text-left hover:text-ao-accent ${now ? "text-ao-muted" : "text-ao-accent underline underline-offset-4"} ${className}`} aria-label={`${now ? `In ${now}. Change the` : "Choose a"} category of ${p.name}`} data-testid={`file-${p.id}`}>
      <span className="truncate">{now ? now.split(" › ").pop() : "Choose a category"}</span>
      <ChevronDown aria-hidden className="h-4 w-4 shrink-0" />
    </button>
  );
}

const Thumb = ({ p, className }) => (p.image_url ? <img src={img(p.image_url)} alt="" className={`object-contain bg-ao-well ${className}`} /> : <span className={`grid place-items-center bg-ao-well text-ao-faint ${className}`} title="No photograph yet"><ImageIcon className="h-5 w-5" strokeWidth={1.4} aria-hidden /></span>);

export function Inventory({ products, reload, edit }) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [stock, setStock] = useState("live");
  const { subtree, reload: reloadCategories } = useCategories();
  const { categories: usual } = useSuggestions();
  const live = products.filter((p) => !hidden(p));
  const demo = products.filter((p) => p.demo).length;
  const demoLive = live.filter((p) => p.demo).length;
  const away = products.length - live.length;
  const unpriced = live.filter((p) => !priceOf(p)).length;

  const shown = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return products.filter((p) =>
      (!cat || subtree(cat).includes(p.category_id)) &&
      (!stock || (stock === "hidden" ? hidden(p) : !hidden(p) && (stock === "live" || (stock === "unpriced" ? !priceOf(p) : stock === "in" ? p.in_stock : !p.in_stock)))) &&
      words.every((w) => [p.name, p.sku, p.origin, p.state, p.payee_name].join(" ").toLowerCase().includes(w)));
  }, [products, q, cat, stock, subtree]);

  const change = async (p, what) => {
    try {
      await api.patch(`/portal/products/${p.id}`, what);
      reload();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };
  // Its category comes back with it, if that had been taken out of the shop
  const putBack = async (p) => {
    await change(p, { in_store: true });
    await reloadCategories();
  };
  const file = async (p, to) => {
    try {
      const category_id = await realCategory(to);
      await api.patch(`/portal/products/${p.id}`, category_id ? { category_id } : { clear_category: true });
      toast.success(category_id ? `Moved ${p.name}` : `${p.name} is in no category now`);
      await Promise.all([reload(), reloadCategories()]);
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
    if (!add && !window.confirm(`Delete all ${demo} demo items for good?`)) return;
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
          <p className="text-[16px] text-ao-muted mt-3">{live.length} items in the store, {live.filter((p) => !p.in_stock).length} out of stock{unpriced > 0 && `, ${unpriced} waiting for a price`}{away > 0 && `. ${away} hidden and saved`}</p>
          {unpriced > 0 && <p className="mt-2 max-w-[70ch] text-[16px] text-ao-muted" data-testid="unpriced-note">Shoppers see "Price on request" on an item with no price, and can ask you for it. Add its price and photographs and it can be bought.</p>}
        </div>
        <button onClick={() => edit("new")} className="bq-btn" data-testid="add-product-button">Add an item</button>
      </div>

      {demo > 0 ? (
        <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md border border-dashed border-ao-line-strong px-4 py-3 text-[15px] text-ao-ink-2" data-testid="demo-banner">
          <span className="flex-1 min-w-[220px]">{demoLive ? `${demoLive} demo items are showing in the store so you can see how it looks. Remove them before you launch.` : `${demo} demo items are saved here, hidden from shoppers.`}</span>
          <button onClick={() => demoAction(false)} className="text-ao-accent underline underline-offset-4" data-testid="demo-remove">Delete demo items</button>
        </div>
      ) : (
        <button onClick={() => demoAction(true)} className="mt-4 text-[15px] text-ao-faint hover:text-ao-accent underline underline-offset-4" data-testid="demo-add">Add demo items</button>
      )}

      <div className="mt-6 grid grid-cols-2 sm:grid-cols-[1fr_180px_160px] gap-3">
        <div className="relative col-span-2 sm:col-span-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ao-faint" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, SKU, region, state or admin" className={`${field} pl-9`} aria-label="Search inventory" data-testid="inventory-search" />
        </div>
        <CategoryPicker value={cat} onChange={setCat} empty="All categories" usual={usual} className={field} aria-label="Category" />
        <select value={stock} onChange={(e) => setStock(e.target.value)} className={field} aria-label="Show" data-testid="inventory-show">
          <option value="live">In the store</option>
          <option value="in">In stock</option>
          <option value="out">Out of stock</option>
          <option value="unpriced">Waiting for a price</option>
          <option value="hidden">Hidden and saved</option>
          <option value="">Everything</option>
        </select>
      </div>

      {shown.length === 0 ? (
        <p className="py-12 text-[17px] text-ao-muted">{cat && !products.some((p) => subtree(cat).includes(p.category_id)) ? "No items are filed in this category yet. Choose it when you add or edit an item, or clear the filter." : products.length ? "Nothing matches. Clear the search or filters to see every item." : "No items yet. Add your first one to open the store."}</p>
      ) : (
        <>
          <div className="hidden md:block mt-5 overflow-x-auto">
            <table className="w-full text-[16px]">
              <thead>
                <tr className="text-left text-[14px] text-ao-accent bg-ao-well">
                  {["Item", "Product name", "SKU", "Category", "Admin", "Home page", "Price", "Cost", "Margin", "In stock", ""].map((h, i) => <th key={i} className={`font-semibold px-3 py-3 whitespace-nowrap ${["Price", "Cost", "Margin"].includes(h) ? "text-right" : ""}`}>{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {shown.map((p) => {
                  const m = margin(p);
                  return (
                    <tr key={p.id} className="border-b border-ao-line hover:bg-ao-ink/[0.025]" data-testid={`product-row-${p.id}`}>
                      <td className="px-3 py-2.5"><Thumb p={p} className="h-14 w-14 min-w-14" /></td>
                      <td className="px-3 py-2.5">
                        <button onClick={() => edit(p.id)} className="text-left hover:text-ao-accent">{p.name}</button>
                        {p.demo && <span className="ml-2 text-[13px] text-ao-faint">demo</span>}
                        {hidden(p) && <span className="ml-2 text-[14px] text-ao-alert" data-testid={`hidden-${p.id}`}>Hidden from shoppers. <button onClick={() => putBack(p)} className="underline underline-offset-4" data-testid={`put-in-store-${p.id}`}>Put in store</button></span>}
                        <p className="text-[14px] text-ao-faint">{place(p) || "No region"}</p>
                      </td>
                      <td className="px-3 py-2.5 text-ao-muted tabular-nums whitespace-nowrap">{p.sku || "–"}</td>
                      <td className="px-3 py-2.5 max-w-[220px]"><FileUnder p={p} usual={usual} onFile={file} /></td>
                      <td className="px-3 py-2.5 text-ao-muted">{p.payee_name || "–"}</td>
                      <td className="px-3 py-2.5">
                        {HOME.map(([k, l]) => (
                          <label key={k} className="flex items-center gap-2 whitespace-nowrap py-0.5 text-[15px]">
                            <input type="checkbox" checked={Boolean(p[k])} onChange={(e) => change(p, { [k]: e.target.checked })} className="h-4 w-4 accent-[rgb(var(--ao-btn))]" aria-label={`${l}: ${p.name}`} data-testid={`${k}-${p.id}`} /> {l}
                          </label>
                        ))}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{p.sale_price ? <><span className="text-ao-accent">{inr(p.sale_price)}</span><br /><span className="text-[14px] text-ao-faint line-through">{inr(p.price)}</span></> : p.price ? inr(p.price) : <button onClick={() => edit(p.id)} className="text-ao-accent underline underline-offset-4" data-testid={`add-price-${p.id}`}>Add a price</button>}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-ao-muted">{p.cost_price != null ? inr(p.cost_price) : "–"}</td>
                      <td className={`px-3 py-2.5 text-right tabular-nums ${m != null && m < 20 ? "text-ao-alert" : "text-ao-muted"}`}>{m != null ? `${m}%` : "–"}</td>
                      <td className="px-3 py-2.5"><Switch checked={p.in_stock} onCheckedChange={(v) => change(p, { in_stock: v })} aria-label={`${p.name} in stock`} data-testid={`stock-toggle-${p.id}`} /></td>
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
                <Thumb p={p} className="h-16 w-16 shrink-0" />
                <div className="flex-1 min-w-0">
                <button onClick={() => edit(p.id)} className="block w-full text-left">
                  <p className="font-display text-[24px] leading-tight truncate">{p.name}</p>
                  {hidden(p) && <p className="text-[14px] text-ao-alert">Hidden from shoppers</p>}
                  {!p.image_url && <p className="text-[14px] text-ao-muted">No photograph yet</p>}
                  {p.sku && <p className="text-[14px] text-ao-muted">{p.sku}</p>}
                  <p className="text-[15px] text-ao-accent">{priceText(priceOf(p))}{p.cost_price != null ? <span className="text-ao-muted">, cost {inr(p.cost_price)}</span> : null}</p>
                </button>
                <FileUnder p={p} usual={usual} onFile={file} className="mt-1 py-1 text-[15px]" />
                {hidden(p) && <button onClick={() => putBack(p)} className="block py-1 text-[15px] text-ao-accent underline underline-offset-4" data-testid={`put-back-${p.id}`}>Put in store</button>}
                </div>
                <Switch checked={p.in_stock} onCheckedChange={(v) => change(p, { in_stock: v })} aria-label={`${p.name} in stock`} />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

const EMPTY = { sku: "", name: "", category_id: "", origin: "", state: "", price: "", sale_price: "", cost_price: "", description: "", images: [], video_url: "", highlights: [], is_new: true, is_best: false, is_deal: false, is_hot: false, in_stock: true, in_store: true, payee_id: "" };
const blankIfNone = (p) => ({ price: p.price ?? "", sale_price: p.sale_price ?? "", cost_price: p.cost_price ?? "", category_id: p.category_id || "" });
// Items from before they could have several photographs carry just the one
const photosOf = (p) => (p.images?.length ? p.images : [p.image_url].filter(Boolean));
// Only what the form edits is sent back, so nothing else about the item can be changed by saving it
const editable = (f) => Object.fromEntries(Object.keys(EMPTY).map((k) => [k, f[k]]));

const PAID = {
  razorpay: "Shoppers pay online into this admin's own Razorpay account.",
  bank: "Shoppers pay by bank transfer into this admin's account.",
  upi: "Shoppers pay this admin by UPI.",
  later: "This admin hasn't set up online payment, so shoppers pay after you confirm the order. They can add Razorpay, UPI or a bank account under Payments.",
};

export function ItemForm({ initial, done, category = "", stateId = "" }) {
  const [f, setF] = useState(() => (initial ? { ...EMPTY, ...initial, ...blankIfNone(initial), images: photosOf(initial), in_store: !hidden(initial) } : { ...EMPTY, category_id: category }));
  const [regions, setRegions] = useState([]);
  const [states, setStates] = useState([]);
  const { reload: reloadCategories } = useCategories();
  const { categories: usual, states: usualStates } = useSuggestions();
  const [under, setUnder] = useState("");
  const { admins, me } = useAdmins();
  // Only whoever is paid for an item, or the main admin, can change who that is
  const mayGive = !initial || me?.main || initial.payee_id === me?.id;
  // With several admins one has to be chosen on purpose; with one there's nothing to choose
  const payee = f.payee_id || (admins.length === 1 ? admins[0].id : "");
  const paidTo = admins.find((a) => a.id === payee);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [filming, setFilming] = useState(false);
  const ch = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const everyState = useMemo(() => [...new Set([...states, ...usualStates, f.state].filter(Boolean))].sort((a, b) => a.localeCompare(b)), [states, usualStates, f.state]);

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
    const { data } = await api.post("/admin/categories", { name, parent_id: await realCategory(under) });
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

  const save = async (e) => {
    e.preventDefault();
    if (f.sale_price !== "" && !Number(f.price)) return toast.error("Give it a price before a sale price.");
    if (f.sale_price !== "" && Number(f.sale_price) >= Number(f.price)) return toast.error("The sale price has to be lower than the price.");
    setBusy(true);
    try {
      // A ready-made category or state is added to the store now that something is filed under it
      const category_id = await realCategory(f.category_id);
      if (category_id !== (f.category_id || null)) reloadCategories();
      if (f.state && !states.includes(f.state)) await api.post("/admin/states", { name: f.state });
      const { in_store, ...rest } = editable(f);
      const body = { ...rest, price: f.price === "" ? null : Number(f.price), sale_price: f.sale_price === "" ? null : Number(f.sale_price), cost_price: cost, category_id, payee_id: payee || null };
      if (initial) {
        await api.patch(`/portal/products/${initial.id}`, { ...body, in_store, clear_price: body.price === null, clear_sale: body.sale_price === null, clear_cost: cost === null, clear_category: !category_id });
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
      {initial?.research && (
        <div className="mt-6 rounded-md bg-ao-hilite px-4 py-3 text-[16px] text-ao-ink" data-testid="research-note">
          <p className="font-bold">From your research: {initial.research.decision}, {initial.research.points} out of 100</p>
          <p className="mt-1">{initial.research.check} Only admins see this.</p>
        </div>
      )}
      {Section({ title: "Product details", children: (
        <>
          <div><label className={label} htmlFor="sku">SKU or barcode</label><input id="sku" value={f.sku} onChange={ch("sku")} placeholder="AO-1013" className={field} /></div>
          <div><label className={label} htmlFor="name">Product name</label><input id="name" required minLength={2} value={f.name} onChange={ch("name")} className={field} data-testid="product-form-name" /></div>
          <div><label className={label} htmlFor="cat">Category</label>
            <CategoryPicker id="cat" value={f.category_id} onChange={(v) => setF({ ...f, category_id: v })} empty="Choose a category" usual={usual} className={field} data-testid="product-form-category" />
            <AddInline id="new-category" what="category" placeholder="e.g. Terracotta" onAdd={addCategory}>
              <CategoryPicker value={under} onChange={setUnder} empty="At the top level" usual={usual} className={field} aria-label="Put it inside" data-testid="new-category-under" />
            </AddInline>
          </div>
          <div><label className={label} htmlFor="origin">Region, optional</label>
            <input id="origin" list="regions" value={f.origin} onChange={ch("origin")} placeholder="Choose or type a new one" className={field} data-testid="product-form-origin" />
            <datalist id="regions">{regions.map((r) => <option key={r} value={r} />)}</datalist>
          </div>
          <div><label className={label} htmlFor="state">State</label>
            <select id="state" value={f.state || ""} onChange={ch("state")} className={field} data-testid="product-form-state">
              <option value="">No state</option>
              {everyState.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <AddInline id="new-state" what="state" placeholder="e.g. Gujarat" onAdd={addState} />
          </div>
        </>
      ) })}
      {admins.length > 0 && Section({ title: "Whose item is it?", children: (
        <div className="sm:col-span-3"><label className={label} htmlFor="payee">Admin who is paid for this item</label>
          <select id="payee" required value={payee} onChange={ch("payee_id")} disabled={!mayGive} className={`${field} sm:max-w-[420px] disabled:opacity-60`} data-testid="product-form-payee">
            <option value="">Choose an admin</option>
            {admins.map((a) => <option key={a.id} value={a.id}>{a.name}{a.me ? " (you)" : ""}</option>)}
          </select>
          {paidTo && <p className="mt-2 text-[15px] text-ao-muted max-w-[70ch]" data-testid="payee-method">{PAID[paidTo.method]}</p>}
          {!mayGive && <p className="mt-2 text-[15px] text-ao-muted">Only this admin or the main admin can change it.</p>}
        </div>
      ) })}
      {Section({ title: "Pricing", children: (
        <>
          <div><label className={label} htmlFor="price">Price (₹), empty for "Price on request"</label><input id="price" type="number" min="1" step="any" value={f.price} onChange={ch("price")} className={field} data-testid="product-form-price" /></div>
          <div><label className={label} htmlFor="sale">Sale price (₹), optional</label><input id="sale" type="number" min="1" step="any" value={f.sale_price} onChange={ch("sale_price")} className={field} data-testid="product-form-sale-price" /></div>
          <div><label className={label} htmlFor="cost">Cost to source (₹), only you see this</label><input id="cost" type="number" min="0" step="any" value={f.cost_price} onChange={ch("cost_price")} className={field} data-testid="product-form-cost" /></div>
          <p className="sm:col-span-3 text-[15px] text-ao-muted -mt-1" aria-live="polite">
            {m == null ? "Add the cost to see your margin and include this item in gross profit reports." : <>Margin at {inr(price)}: <span className={m < 20 ? "text-ao-alert" : "text-ao-accent-soft"}>{inr(price - cost)} ({m}%)</span></>}
          </p>
        </>
      ) })}
      {Section({ title: "Listing", children: (
        <>
          <div className="sm:col-span-3">
            <span className={label}>Photographs, up to {MAX_PHOTOS}</span>
            <PhotoPicker images={f.images} onChange={(fn) => setF((x) => ({ ...x, images: fn(x.images) }))} onBusy={setUploading} />
          </div>
          <div className="sm:col-span-3">
            <span className={label}>Video, optional</span>
            <VideoPicker src={f.video_url} onChange={(video_url) => setF((x) => ({ ...x, video_url }))} onBusy={setFilming} />
          </div>
          <div className="sm:col-span-3">
            <span className={label}>Messages for shoppers, optional</span>
            <HighlightPicker value={f.highlights} onChange={(highlights) => setF((x) => ({ ...x, highlights }))} />
          </div>
          <div className="sm:col-span-3"><label className={label} htmlFor="desc">Description</label>
            <DescriptionEditor id="desc" value={f.description} onChange={(description) => setF((x) => ({ ...x, description }))} className={`${field} h-auto py-2.5`} />
          </div>
          <div className="sm:col-span-3" data-testid="home-ticks">
            <span className={label}>Show on the home page</span>
            <div className="flex flex-wrap gap-x-8 gap-y-3 text-[17px]">
              {HOME.map(([k, l]) => (
                <label key={k} className="flex items-center gap-3"><input type="checkbox" checked={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.checked })} className="h-5 w-5 accent-[rgb(var(--ao-btn))]" data-testid={`product-form-${k}`} /> {l}</label>
              ))}
            </div>
          </div>
          <div className="sm:col-span-3 flex flex-wrap gap-x-8 gap-y-3 text-[16px]">
            <label className="flex items-center gap-3"><Switch checked={f.is_new} onCheckedChange={(v) => setF({ ...f, is_new: v })} data-testid="product-form-is-new" /> Show under new arrivals</label>
            <label className="flex items-center gap-3"><Switch checked={f.in_stock} onCheckedChange={(v) => setF({ ...f, in_stock: v })} data-testid="product-form-in-stock" /> In stock</label>
            {initial && <label className="flex items-center gap-3"><Switch checked={f.in_store} onCheckedChange={(v) => setF({ ...f, in_store: v })} data-testid="product-form-in-store" /> In the store (off hides it from shoppers)</label>}
          </div>
        </>
      ) })}
      <div className="flex gap-3 mt-10">
        <button disabled={busy || uploading || filming} className="bq-btn min-w-[160px]" data-testid="product-form-submit">{busy ? "Saving…" : initial ? "Save changes" : "Add to store"}</button>
        <button type="button" onClick={() => done(false)} className="bq-ghost">Cancel</button>
      </div>
    </form>
  );
}
