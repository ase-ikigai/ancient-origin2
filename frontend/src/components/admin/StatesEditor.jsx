import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { ItemChecklist } from "@/components/admin/ItemChecklist";
import { SuggestionPicker, useSuggestions } from "@/components/admin/Suggestions";
import { api, errMsg } from "@/lib/api";

const field = "h-10 w-full rounded-md border border-ao-line bg-ao-sunk px-3 text-[16px] text-ao-ink placeholder:text-ao-faint outline-none focus:border-ao-accent/70";

// What shoppers can see
const usable = (products) => products.filter((p) => p.status !== "rejected" && p.status !== "pending");

// One state: its pieces, filing more under it, renaming and removing it
function Detail({ st, products, reloadProducts, reload, go, close }) {
  const [name, setName] = useState(st.name);
  const [busy, setBusy] = useState(false);
  const here = usable(products).filter((p) => p.state === st.name);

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

  return (
    <div className="rounded-md border border-ao-line bg-ao-raised p-5 sm:p-6 space-y-7" data-testid="state-detail">
      <div>
        <h2 className="font-display text-[30px] leading-tight">{st.name}</h2>
        <p className="text-[15px] text-ao-muted mt-1">{here.length === 0 ? "No pieces yet" : `${here.length} ${here.length === 1 ? "piece" : "pieces"}`}</p>
      </div>

      <ItemChecklist
        id="state"
        title={`Items from ${st.name}`}
        products={products}
        isHere={(p) => p.state === st.name}
        elsewhere={(p) => p.state}
        onTick={async (p, on) => {
          await api.patch(`/portal/products/${p.id}`, { state: on ? st.name : "" });
          await reloadProducts();
        }}
        onNew={() => go("inventory", { item: "new", state: st.id })}
        onEdit={(p) => go("inventory", { item: p.id, state: st.id })}
      />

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
          className="text-[16px] text-ao-alert underline underline-offset-4 hover:text-ao-alert"
          data-testid="state-delete"
        >
          Remove {st.name}
        </button>
      </div>
      <button onClick={close} className="lg:hidden text-[15px] text-ao-muted underline underline-offset-4">Back to the list</button>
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
      <p className="text-[16px] text-ao-muted mt-3 max-w-[64ch]">Shoppers browse by state from the shop menu; a state shows there once it has a piece. Add only the states you have pieces from: pick one from the list or type your own. Choose one to tick the items that come from there, rename it or remove it.</p>
      <div className="mt-8 grid lg:grid-cols-[1fr_400px] gap-8 items-start">
        <div className={st ? "hidden lg:block" : ""}>
          <form onSubmit={add} className="flex gap-2 mb-4">
            <label className="sr-only" htmlFor="state-new">New state</label>
            <input id="state-new" value={name} onChange={(e) => setName(e.target.value)} placeholder="Add a state or region, e.g. Kutch" className={field} data-testid="state-new" />
            <button disabled={busy || !name.trim()} className="bq-btn !h-10 shrink-0" data-testid="state-add"><Plus className="h-4 w-4" /> Add</button>
          </form>
          {list && <SuggestionPicker id="state-usual" label="Or pick an Indian state or territory" options={offered} onAdd={create} />}
          {failed ? <p className="text-ao-alert">The states couldn't be loaded. Refresh the page to try again.</p> : !list ? <p className="text-ao-muted">Loading states…</p> : list.length === 0 ? (
            <p className="text-[17px] text-ao-muted py-6">No states yet. Add the first one above.</p>
          ) : (
            <ul className="rounded-md border border-ao-line p-2 grid sm:grid-cols-2" data-testid="state-list">
              {list.map((s) => (
                <li key={s.id}>
                  <button onClick={() => setSel(s.id)} className={`w-full flex items-center justify-between gap-2 rounded-md px-3 py-2 text-left text-[16px] ${sel === s.id ? "bg-ao-hilite text-ao-accent" : "text-ao-ink hover:bg-ao-ink/[0.03]"}`} data-testid={`state-${s.id}`}>
                    <span className="truncate">{s.name}</span>
                    <span className="text-[14px] text-ao-faint tabular-nums">{count(s.name) || ""}</span>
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
          <p className="hidden lg:block text-[16px] text-ao-muted pt-14">Choose a state on the left to file pieces under it, rename it or remove it.</p>
        )}
      </div>
    </div>
  );
}
