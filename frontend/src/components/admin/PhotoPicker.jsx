import { useRef, useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, Upload, X } from "lucide-react";
import { api, errMsg, img, isSample } from "@/lib/api";

export const MAX_PHOTOS = 5;
const small = "h-8 w-8 grid place-items-center text-ao-ink hover:text-ao-accent disabled:opacity-30";

// Up to five photographs, chosen together or a few at a time. The first is the main one, which cards
// and orders show; the arrows change the order. `onChange` takes a function of the list, so uploads
// that finish after other changes don't undo them. A sample picture gives way to the first real one.
export function PhotoPicker({ images, onChange, onBusy }) {
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const working = (v) => {
    setBusy(v);
    onBusy(v);
  };

  const upload = async (e) => {
    const chosen = [...e.target.files];
    e.target.value = ""; // so the same file can be chosen again after removing it
    if (!chosen.length) return;
    const room = MAX_PHOTOS - images.filter((u) => !isSample(u)).length;
    if (chosen.length > room) toast.error(`An item can have ${MAX_PHOTOS} photos, so only the first ${room} of these will be added.`);
    working(true);
    const sent = await Promise.all(chosen.slice(0, room).map(async (file) => {
      const fd = new FormData();
      fd.append("file", file);
      try {
        return (await api.post("/upload", fd, { headers: { "Content-Type": "multipart/form-data" } })).data.url;
      } catch (err) {
        toast.error(`${file.name}: ${errMsg(err)}`);
        return null;
      }
    }));
    const added = sent.filter(Boolean);
    if (added.length) onChange((list) => [...list.filter((u) => !isSample(u)), ...added].slice(0, MAX_PHOTOS));
    working(false);
  };
  const swap = (i, j) => onChange((list) => list.map((x, n) => (n === i ? list[j] : n === j ? list[i] : x)));

  return (
    <div data-testid="photo-picker">
      <input ref={input} type="file" accept="image/*" multiple className="hidden" onChange={upload} aria-label="Photos" data-testid="photo-input" />
      <ul className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {images.map((src, i) => (
          <li key={src} className="border border-ao-line bg-ao-raised" data-testid={`photo-${i}`}>
            <img src={img(src)} alt={`Photo ${i + 1}`} className="aspect-square w-full object-cover" />
            <div className="flex items-center justify-between border-t border-ao-line px-1">
              <button type="button" className={small} disabled={i === 0} onClick={() => swap(i, i - 1)} aria-label={`Move photo ${i + 1} earlier`}><ArrowLeft className="h-4 w-4" /></button>
              <span className="text-[15px] font-semibold text-ao-muted">{i ? i + 1 : "Main"}</span>
              <button type="button" className={small} disabled={i === images.length - 1} onClick={() => swap(i, i + 1)} aria-label={`Move photo ${i + 1} later`}><ArrowRight className="h-4 w-4" /></button>
              <button type="button" className={small} onClick={() => onChange((list) => list.filter((x) => x !== src))} aria-label={`Remove photo ${i + 1}`}><X className="h-4 w-4" /></button>
            </div>
          </li>
        ))}
        {images.length < MAX_PHOTOS && (
          <li>
            <button type="button" disabled={busy} onClick={() => input.current.click()} className="grid h-full min-h-[180px] w-full place-items-center border border-dashed border-ao-line-strong bg-ao-sunk px-2 text-center text-[16px] font-semibold text-ao-muted hover:border-ao-accent" data-testid="photo-add">
              <span className="flex flex-col items-center gap-2"><Upload className="h-5 w-5" />{busy ? "Uploading…" : images.length ? "Add more photos" : "Add photos"}</span>
            </button>
          </li>
        )}
      </ul>
      <p className="mt-2 text-[15px] text-ao-muted">{images.length} of {MAX_PHOTOS} photos. Large, sharp photos (1,200 pixels wide or more, up to 5 MB each) look best. Cards crop them to a square, so keep the piece in the middle; its own page shows them whole.</p>
    </div>
  );
}
