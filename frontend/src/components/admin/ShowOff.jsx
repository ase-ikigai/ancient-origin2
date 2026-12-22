import { useRef, useState } from "react";
import { toast } from "sonner";
import { Plus, Video, X } from "lucide-react";
import { api, errMsg, img } from "@/lib/api";

const field = "h-10 min-w-0 flex-1 rounded-md border border-ao-line bg-ao-sunk px-3 text-[16px] text-ao-ink placeholder:text-ao-faint outline-none focus:border-ao-accent/70";

// One short video of the item, shown after its photographs
export function VideoPicker({ src, onChange, onBusy }) {
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const upload = async (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    setBusy(true);
    onBusy(true);
    try {
      onChange((await api.post("/upload", fd, { headers: { "Content-Type": "multipart/form-data" } })).data.url);
    } catch (err) {
      toast.error(`${file.name}: ${errMsg(err)}`);
    } finally {
      setBusy(false);
      onBusy(false);
    }
  };
  return (
    <div data-testid="video-picker">
      <input ref={input} type="file" accept="video/mp4,video/webm" className="hidden" onChange={upload} aria-label="Video file" data-testid="video-input" />
      {src && <video src={img(src)} controls playsInline preload="metadata" className="mb-3 max-h-[280px] rounded-md border border-ao-line" data-testid="video-preview" />}
      <div className="flex flex-wrap gap-3">
        <button type="button" disabled={busy} onClick={() => input.current.click()} className="bq-ghost !h-10 !px-4 !text-[16px]" data-testid="video-add"><Video className="h-4 w-4" />{busy ? "Uploading…" : src ? "Change the video" : "Add a video"}</button>
        {src && <button type="button" onClick={() => onChange("")} className="px-2 text-[15px] text-ao-muted hover:text-ao-alert" data-testid="video-remove">Remove the video</button>}
      </div>
      <p className="mt-2 text-[15px] text-ao-muted">An MP4 or WebM file, up to 15 MB: about 30 seconds of the piece being held, worn or made.</p>
    </div>
  );
}

export const MOST_HIGHLIGHTS = 6;
export const IDEAS = ["Handmade", "Plastic free", "Screen free", "Natural dyes", "Eco-friendly", "One of a kind", "Ready to gift", "Made by women artisans"];

// Short messages shoppers see on the item: ready-made ones to tick, and the owner's own
export function HighlightPicker({ value, onChange }) {
  const [own, setOwn] = useState("");
  const full = value.length >= MOST_HIGHLIGHTS;
  const has = (t) => value.some((v) => v.toLowerCase() === t.toLowerCase());
  const addOwn = () => {
    const t = own.trim().replace(/\s+/g, " ");
    if (t && !has(t)) onChange([...value, t]);
    setOwn("");
  };
  return (
    <div data-testid="highlight-picker">
      <div className="flex flex-wrap gap-2">
        {[...IDEAS, ...value.filter((v) => !IDEAS.includes(v))].map((t) => {
          const on = value.includes(t);
          return (
            <button key={t} type="button" aria-pressed={on} disabled={!on && full} onClick={() => onChange(on ? value.filter((v) => v !== t) : [...value, t])} className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[15px] disabled:opacity-45 ${on ? "border-ao-accent bg-ao-hilite text-ao-ink font-semibold" : "border-ao-line text-ao-ink-2 hover:border-ao-accent"}`}>
              {t}{on && <X className="h-3.5 w-3.5" aria-hidden />}
            </button>
          );
        })}
      </div>
      <div className="mt-3 flex max-w-[420px] gap-2">
        <input value={own} maxLength={40} disabled={full} onChange={(e) => setOwn(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addOwn(); } }} placeholder="Or write your own" aria-label="Your own message" className={field} data-testid="highlight-own" />
        <button type="button" onClick={addOwn} disabled={full || !own.trim()} className="bq-ghost !h-10 !px-4 !text-[16px]" data-testid="highlight-add"><Plus className="h-4 w-4" />Add</button>
      </div>
      <p className="mt-2 text-[15px] text-ao-muted">Up to {MOST_HIGHLIGHTS}. Choose only what is true of this item.</p>
    </div>
  );
}
