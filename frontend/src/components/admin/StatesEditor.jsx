import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Pencil, Plus } from "lucide-react";
import { SuggestionPicker, useSuggestions } from "@/components/admin/Suggestions";
import { api, errMsg, img, inr } from "@/lib/api";

const field = "h-10 w-full rounded-md border border-ao-line bg-ao-sunk px-3 text-[14px] text-ao-ink placeholder:text-ao-faint outline-none focus:border-ao-accent/70";

// Every piece in the workspace that isn't turned down, so a state shows what's waiting for approval too
const usable = (products) => products.filter((p) => p.status !== "rejected");

// One state: its pieces, filing more under it, renaming and removing it
function Detail({ st, products, reloadProducts, reload, go, close }) {
  const [name, setName] = useState(st.name);
  const [pick, setPick] = useState("");
  const [busy, setBusy] = useState(false);
  const live = usable(products);
  const here = live.filter((p) => p.state === st.name);
  const others = live.filter((p) => p.state !== st.name).sort((a, b) => a.name.localeCompare(b.name));

  const run = async (fn, ok, after) => {
    setBusy(true);
    try {
      await fn();
      toast.success(ok);
      await Promise.all([reload(), reloadProducts()]);
      after?.();
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  const fileHere = (e) => {
    e.preventDefault();
    const p = live.find((x) => x.id === pick);
    run(() => api.patch(`/portal/products/${p.id}`, { state: st.name }), `${p.name} is now filed under ${st.name}`, () => setPick(""));
  };

  return (
    <div className="rounded-md border border-ao-line bg-ao-raised p-5 sm:p-6 space-y-7" data-testid="state-detail">
      <div>
        <h2 className="font-display text-[30px] leading-tight">{st.name}</h2>
        <p className="text-[13px] text-ao-muted mt-1">{here.length === 0 ? "No pieces yet" : `${here.length} ${here.length === 1 ? "piece" : "pieces"}`}</p>
      </div>

      <div data-testid="state-items">
        <div className="flex items-center justify-between gap-3">
          <p className="font-display text-[24px] text-ao-accent">Items from {st.name}</p>
          <button onClick={() => go("inventory", { item: "new", state: st.id })} className="bq-btn !h-9 !px-3.5 !text-[13px] shrink-0" data-testid="state-add-item"><Plus className="h-4 w-4" /> Add a new item here</button>
        </div>
        {here.length === 0 ? (
          <p className="text-[13px] text-ao-muted mt-3">Nothing filed here yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-ao-line rounded-md border border-ao-line" data-testid="state-item-list">
            {here.map((p) => (
              <li key={p.id} className="flex items-center gap-3 px-3 py-2">
                <img src={img(p.image_url)} alt="" className="h-9 w-9 rounded object-cover bg-ao-well" />
                <span className="flex-1 min-w-0 truncate text-[14px]">{p.name}</span>
                <span className="text-[12px] text-ao-muted tabular-nums">{inr(p.sale_price || p.price)}</span>
                <button onClick={() => go("inventory", { item: p.id, state: st.id })} className="p-1.5 text-ao-muted hover:text-ao-accent" aria-label={`Edit ${p.name}`} data-testid={`state-edit-item-${p.id}`}><Pencil className="h-4 w-4" /></button>
              </li>
            ))}
          </ul>
        )}
        {others.length > 0 && (
          <form onSubmit={fileHere} className="flex gap-2 mt-3">
            <label className="sr-only" htmlFor="state-move-item">File an existing item here</label>
            <select id="state-move-item" value={pick} onChange={(e) => setPick(e.target.value)} className={field} data-testid="state-move-item">
              <option value="">File an existing item here</option>
              {others.map((p) => <option key={p.id} value={p.id}>{p.name}{p.state ? ` (now ${p.state})` : ""}</option>)}
            </select>
            <button disabled={busy || !pick} className="bq-ghost !h-10 shrink-0" data-testid="state-move-item-submit">File here</button>
          </form>
        )}
      </div>

      <form onSubmit={(e) => { e.preventDefault(); run(() => api.patch(`/admin/states/${st.id}`, { name }), `Renamed to ${name.trim()}`); }} className="flex gap-2">
        <label className="sr-only" htmlFor="state-name">Name</label>
        <input id="state-name" value={name} onChange={(e) => setName(e.target.value)} required className={field} data-testid="state-name" />
        <button disabled={busy || !name.trim() || name.trim() === st.name} className="bq-ghost !h-10 shrink-0" data-testid="state-rename">Rename</button>
      </form>

      <div className="border-t border-ao-line pt-5">
        <button
          disabled={busy}
          onClick={() => {
            if (!window.confirm(here.length ? `Remove ${st.name}? Its ${here.length} ${here.length === 1 ? "piece stays" : "pieces stay"} in the store without a state.` : `Remove ${st.name}?`)) return;
            run(() => api.delete(`/admin/states/${st.id}`), `Removed ${st.name}`, close);
          }}
          className="text-[14px] text-ao-alert underline underline-offset-4 hover:text-ao-alert"
          data-testid="state-delete"
        >
          Remove {st.name}
        </button>
      </div>
      <button onClick={close} className="lg:hidden text-[13px] text-ao-muted underline underline-offset-4">Back to the list</button>
    </div>
  );
}

// The states shoppers can browse by in the menu. The owner adds their own (a region, a district),
// renames or removes them, and files pieces under each.
export function StatesEditor({ products = [], reloadProducts, go, selected = null }) {
  const [list, setList] = useState(null);
  const [failed, setFailed] = useState(false);
  const [sel, setSel] = useState(selected);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const { states: usual } = useSuggestions();
  const reload = () => api.get("/states").then((r) => setList(r.data)).catch(() => setFailed(true));
  useEffect(() => {
    reload();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const count = (n) => usable(products).filter((p) => p.state === n).length;
  const st = list?.find((s) => s.id === sel);

  const have = new Set((list || []).map((s) => s.name.toLowerCase()));
  const offered = usual.filter((n) => !have.has(n.toLowerCase()));

  const create = async (n) => {
    const { data } = await api.post("/admin/states", { name: n });
    toast.success(`Added ${data.name}`);
    await reload();
    setSel(data.id);
  };
  const add = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await create(name);
      setName("");
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div data-testid="states-editor">
      <h1 className="font-display text-[40px] leading-none">States</h1>
      <p className="text-[14px] text-ao-muted mt-3 max-w-[64ch]">Shoppers browse by state from the shop menu; a state shows there once it has a piece. Add only the states you have pieces from: pick one from the list or type your own. Choose one to file pieces under it, rename it or remove it.</p>
      <div className="mt-8 grid lg:grid-cols-[1fr_400px] gap-8 items-start">
        <div className={st ? "hidden lg:block" : ""}>
          <form onSubmit={add} className="flex gap-2 mb-4">
            <label className="sr-only" htmlFor="state-new">New state</label>
            <input id="state-new" value={name} onChange={(e) => setName(e.target.value)} placeholder="Add a state or region, e.g. Kutch" className={field} data-testid="state-new" />
            <button disabled={busy || !name.trim()} className="bq-btn !h-10 shrink-0" data-testid="state-add"><Plus className="h-4 w-4" /> Add</button>
          </form>
          {list && <SuggestionPicker id="state-usual" label="Or pick an Indian state or territory" options={offered} onAdd={create} />}
          {failed ? <p className="text-ao-alert">The states couldn't be loaded. Refresh the page to try again.</p> : !list ? <p className="text-ao-muted">Loading states…</p> : list.length === 0 ? (
            <p className="text-[15px] text-ao-muted py-6">No states yet. Add the first one above.</p>
          ) : (
            <ul className="rounded-md border border-ao-line p-2 grid sm:grid-cols-2" data-testid="state-list">
              {list.map((s) => (
                <li key={s.id}>
                  <button onClick={() => setSel(s.id)} className={`w-full flex items-center justify-between gap-2 rounded-md px-3 py-2 text-left text-[14px] ${sel === s.id ? "bg-ao-hilite text-ao-accent" : "text-ao-ink hover:bg-ao-ink/[0.03]"}`} data-testid={`state-${s.id}`}>
                    <span className="truncate">{s.name}</span>
                    <span className="text-[12px] text-ao-faint tabular-nums">{count(s.name) || ""}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        {st ? (
          <div className="lg:sticky lg:top-24">
            <Detail key={`${st.id}:${st.name}`} st={st} products={products} reloadProducts={reloadProducts} reload={reload} go={go} close={() => setSel(null)} />
          </div>
        ) : (
          <p className="hidden lg:block text-[14px] text-ao-muted pt-14">Choose a state on the left to file pieces under it, rename it or remove it.</p>
        )}
      </div>
    </div>
  );
}
