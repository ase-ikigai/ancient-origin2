import { useRef, useState } from "react";
import { toast } from "sonner";
import { pictureOf } from "@/content/categoryPictures";
import { usePictures } from "@/components/site/CategoryTiles";
import { useCategories } from "@/context/CategoriesContext";
import { api, errMsg, img } from "@/lib/api";
import { shrink } from "@/lib/shrink";

const MOST = 12; // photographs offered from the category's own items

// The picture shoppers see on a category's window: one the owner uploads, or a photograph of an item in it
export function CategoryPicture({ n, products, busy, save }) {
  const { subtree } = useCategories();
  const file = useRef(null);
  const [sending, setSending] = useState(false);
  const now = usePictures(products)(n);
  const ids = subtree(n.id);
  const choices = [...new Set(products.filter((p) => p.image_url && ids.includes(p.category_id)).map((p) => p.image_url))].slice(0, MOST);
  const off = busy || sending;

  const upload = async (e) => {
    const [chosen] = e.target.files;
    e.target.value = ""; // so the same one can be chosen again
    if (!chosen) return;
    setSending(true);
    try {
      const fd = new FormData();
      fd.append("file", await shrink(chosen));
      const { data } = await api.post("/upload", fd, { headers: { "Content-Type": "multipart/form-data" } });
      await save(data.url);
    } catch (err) {
      toast.error(errMsg(err));
    }
    setSending(false);
  };

  return (
    <div data-testid="cat-picture">
      <p className="font-display text-[24px] text-ao-accent">Picture</p>
      <div className="mt-3 flex items-start gap-4">
        <span className="grid h-[120px] w-24 shrink-0 place-items-center overflow-hidden rounded-md border border-ao-line bg-ao-well text-center text-[14px] text-ao-muted">
          {now ? <img src={now} alt={`${n.name} now`} className="h-full w-full object-cover" data-testid="cat-picture-now" /> : "No picture"}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[15px] leading-snug text-ao-muted">Shown on this category's window in the shop. An upright photo fits best.</p>
          <input ref={file} type="file" accept="image/*" className="hidden" onChange={upload} aria-label="Picture file" data-testid="cat-picture-file" />
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" disabled={off} onClick={() => file.current.click()} className="bq-ghost !h-9 !px-3.5 !text-[15px]" data-testid="cat-picture-upload">{sending ? "Uploading…" : "Upload a picture"}</button>
            {n.image_url && <button type="button" disabled={off} onClick={() => save("")} className="bq-ghost !h-9 !px-3.5 !text-[15px]" data-testid="cat-picture-reset">{pictureOf(n.name) ? "Use the original" : "Take it off"}</button>}
          </div>
        </div>
      </div>
      {choices.length > 0 && (
        <>
          <p className="mt-4 text-[15px] text-ao-muted">Or use a photo of an item in it:</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {choices.map((u, i) => (
              <li key={u}><button type="button" disabled={off} onClick={() => save(u)} aria-pressed={n.image_url === u} aria-label={`Use item photo ${i + 1}`} className={`block h-14 w-14 overflow-hidden rounded-md border-2 ${n.image_url === u ? "border-ao-accent" : "border-ao-line hover:border-ao-accent/60"}`} data-testid={`cat-picture-item-${i + 1}`}><img src={img(u)} alt="" className="h-full w-full object-cover" /></button></li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
