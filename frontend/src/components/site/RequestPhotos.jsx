import { useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { api, errMsg, img } from "@/lib/api";
import { shrink } from "@/lib/shrink";

const MOST = 5;

// The pictures sent with a request or a message, each opening full size
export function Photos({ list }) {
  if (!list?.length) return null;
  return (
    <ul className="mt-2 flex flex-wrap gap-2">
      {list.map((u, i) => (
        <li key={u}><a href={img(u)} target="_blank" rel="noreferrer"><img src={img(u)} alt={`Sent with this, ${i + 1} of ${list.length}`} loading="lazy" className="h-24 w-24 rounded-md border border-ao-line object-cover" /></a></li>
      ))}
    </ul>
  );
}

// Adds up to five pictures. `to` is where they are sent, `photos` their addresses so far.
export function PhotoField({ id, to = "/requests/photos", photos, onChange, onBusy, label = "Add photos" }) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const add = async (e) => {
    const chosen = [...e.target.files];
    e.target.value = ""; // so the same one can be chosen again after removing it
    const room = MOST - photos.length;
    setProblem(chosen.length > room ? `You can add ${MOST} photos, so only the first ${room} of these were added.` : "");
    setBusy(true);
    onBusy(true);
    const sent = [];
    for (const file of chosen.slice(0, room)) {
      const fd = new FormData();
      fd.append("file", await shrink(file));
      try {
        sent.push((await api.post(to, fd, { headers: { "Content-Type": "multipart/form-data" } })).data.url);
      } catch (err) {
        setProblem(`${file.name}: ${errMsg(err)}`);
      }
    }
    onChange([...photos, ...sent]);
    setBusy(false);
    onBusy(false);
  };
  return (
    <div>
      {photos.length > 0 && (
        <ul className="mb-3 flex flex-wrap gap-3">
          {photos.map((u, i) => (
            <li key={u} className="relative">
              <img src={img(u)} alt={`To send, ${i + 1}`} className="h-24 w-24 rounded-md border border-ao-line object-cover" />
              <button type="button" disabled={busy} onClick={() => onChange(photos.filter((x) => x !== u))} aria-label={`Remove photo ${i + 1}`} className="absolute -right-2 -top-2 grid h-8 w-8 place-items-center rounded-full border border-ao-line bg-ao-raised text-ao-ink"><X className="h-4 w-4" /></button>
            </li>
          ))}
        </ul>
      )}
      {photos.length < MOST && (
        <label className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-dashed border-ao-line-strong bg-ao-sunk px-4 text-[16px] font-semibold text-ao-ink-2 focus-within:border-ao-accent hover:border-ao-accent ${busy ? "opacity-60" : ""}`}>
          <ImagePlus className="h-5 w-5" aria-hidden />{busy ? "Adding…" : label}
          <input type="file" accept="image/*" multiple disabled={busy} onChange={add} className="sr-only" data-testid={`${id}-photos`} />
        </label>
      )}
      {problem && <p className="mt-2 text-[16px] text-ao-alert" role="alert">{problem}</p>}
    </div>
  );
}
