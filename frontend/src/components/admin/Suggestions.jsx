import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { api, errMsg } from "@/lib/api";

const field = "h-10 w-full rounded-md border border-ao-line bg-ao-sunk px-3 text-[14px] text-ao-ink placeholder:text-ao-faint outline-none focus:border-ao-accent/70";

// The usual categories and states the owner can pick from. If they don't load, the pickers simply
// don't show: typing a name still works.
export function useSuggestions() {
  const [s, setS] = useState({ categories: [], states: [] });
  useEffect(() => {
    api.get("/admin/suggestions").then((r) => setS(r.data)).catch(() => {});
  }, []);
  return s;
}

// Runs one "add" at a time, says why if it's refused, and tells the caller whether it worked
function useAdding(onAdd) {
  const [busy, setBusy] = useState(false);
  const add = async (value) => {
    setBusy(true);
    try {
      await onAdd(value);
      return true;
    } catch (err) {
      toast.error(errMsg(err));
      return false;
    } finally {
      setBusy(false);
    }
  };
  return [busy, add];
}

// Choose one of the names not on the list yet, and add it
export function SuggestionPicker({ id, label, options, onAdd }) {
  const [pick, setPick] = useState("");
  const [busy, add] = useAdding(onAdd);
  if (!options.length) return null;
  const submit = async (e) => {
    e.preventDefault();
    if (await add(pick)) setPick("");
  };
  return (
    <form onSubmit={submit} className="flex gap-2 mb-4">
      <label className="sr-only" htmlFor={id}>{label}</label>
      <select id={id} value={pick} onChange={(e) => setPick(e.target.value)} className={field} data-testid={id}>
        <option value="">{label}</option>
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
      <button disabled={busy || !pick} className="bq-ghost !h-10 shrink-0" data-testid={`${id}-add`}>Add</button>
    </form>
  );
}

// Inside the item form: "Add a new category" opens a name box without leaving the item. It isn't a
// form of its own, since it sits within one, so Enter is caught here instead of saving the item.
export function AddInline({ id, what, placeholder, onAdd, children }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [busy, add] = useAdding(onAdd);
  const close = () => {
    setOpen(false);
    setName("");
  };
  const submit = async () => {
    if (!busy && name.trim() && (await add(name))) close();
  };
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="mt-2 inline-flex items-center gap-1 text-[13px] text-ao-accent underline underline-offset-4" data-testid={`${id}-open`}>
        <Plus className="h-3.5 w-3.5" /> Add a new {what}
      </button>
    );
  }
  return (
    <div className="mt-2 space-y-2 rounded-md border border-ao-line p-3" data-testid={`${id}-box`}>
      <input
        autoFocus
        value={name}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== "Enter") return;
          e.preventDefault();
          submit();
        }}
        placeholder={placeholder}
        aria-label={`New ${what}`}
        className={field}
        data-testid={`${id}-name`}
      />
      {children}
      <div className="flex gap-2">
        <button type="button" disabled={busy || !name.trim()} onClick={submit} className="bq-btn !h-9 !px-3.5 !text-[13px]" data-testid={`${id}-add`}>Add</button>
        <button type="button" onClick={close} className="bq-ghost !h-9 !px-3.5 !text-[13px]" data-testid={`${id}-cancel`}>Cancel</button>
      </div>
    </div>
  );
}
