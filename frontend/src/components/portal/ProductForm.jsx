import { useState } from "react";
import { toast } from "sonner";
import { Sparkles, Upload } from "lucide-react";
import { streamPost } from "@/lib/stream";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { api, errMsg, img } from "@/lib/api";
import { CATEGORY_LABELS } from "@/lib/crafts";

const EMPTY = { name: "", origin: "", category: "saree", materials: "", size: "", care: "", price: "", sale_price: "", description: "", image_url: "", is_new: true };
const SIZE_HINT = { leather: "Sizes, e.g. UK 6-10", jacket: "Sizes, e.g. S, M, L, XL", "blue-pottery": "Dimensions, e.g. 25 cm across", apparel: "Sizes" };
const fc = "bg-[#0B0907] border-[#D4AF37]/20";

export function ProductForm({ open, onOpenChange, initial, onSaved }) {
  const [f, setF] = useState(initial ? { ...EMPTY, ...initial, sale_price: initial.sale_price ?? "" } : EMPTY);
  const [busy, setBusy] = useState(false);
  const ch = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const upload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    setBusy(true);
    try {
      const { data } = await api.post("/upload", fd);
      setF((x) => ({ ...x, image_url: data.url }));
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  const [writing, setWriting] = useState(false);
  const writeAI = async () => {
    if (!f.name.trim()) return toast.error("Enter a name first");
    setWriting(true);
    setF((x) => ({ ...x, description: "" }));
    try {
      await streamPost("/ai/describe", { name: f.name, origin: f.origin, category: f.category, notes: initial ? "" : f.description }, (t) => setF((x) => ({ ...x, description: x.description + t })));
    } catch (err) {
      toast.error(err.message);
    } finally {
      setWriting(false);
    }
  };

  const save = async (e) => {
    e.preventDefault();
    const body = { ...f, price: Number(f.price), sale_price: f.sale_price === "" ? null : Number(f.sale_price) };
    setBusy(true);
    try {
      if (initial) {
        const { id, status, created_at, created_by, created_by_name, ...rest } = body;
        await api.patch(`/portal/products/${initial.id}`, { ...rest, clear_sale: body.sale_price === null });
      } else {
        await api.post("/portal/products", body);
      }
      toast.success(initial ? "Saved" : "Added to the store");
      onSaved();
      onOpenChange(false);
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-[#14110E] border-[#D4AF37]/25 text-[#F5EFE6] max-h-[90vh] overflow-y-auto scrollbar-thin" data-testid="product-form-dialog">
        <DialogHeader><DialogTitle className="font-display tracking-wide">{initial ? "Edit item" : "Add a new item"}</DialogTitle></DialogHeader>
        <form onSubmit={save} className="space-y-3">
          <Input required placeholder="Name" value={f.name} onChange={ch("name")} className={fc} data-testid="product-form-name" />
          <div className="grid grid-cols-2 gap-3">
            <select value={f.category} onChange={ch("category")} className={`h-9 rounded-md border px-3 text-sm ${fc}`} data-testid="product-form-category">
              {Object.entries(CATEGORY_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
            <Input placeholder="Origin e.g. Mysore" value={f.origin} onChange={ch("origin")} className={fc} data-testid="product-form-origin" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input placeholder="Materials, e.g. mulberry silk" value={f.materials} onChange={ch("materials")} className={fc} data-testid="product-form-materials" />
            <Input placeholder={SIZE_HINT[f.category] || "Size or length, e.g. 6.3 m with blouse"} value={f.size} onChange={ch("size")} className={fc} data-testid="product-form-size" />
          </div>
          <Input placeholder="Care, e.g. dry clean only" value={f.care} onChange={ch("care")} className={fc} data-testid="product-form-care" />
          <div className="grid grid-cols-2 gap-3">
            <Input required type="number" min="1" placeholder="Price ₹" value={f.price} onChange={ch("price")} className={fc} data-testid="product-form-price" />
            <Input type="number" min="1" placeholder="Sale price ₹ (clearance)" value={f.sale_price} onChange={ch("sale_price")} className={fc} data-testid="product-form-sale-price" />
          </div>
          <button type="button" onClick={writeAI} disabled={writing} className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.15em] text-[#F3E5AB] hover:text-[#D4AF37] disabled:opacity-50" data-testid="product-form-ai-write">
            <Sparkles className="h-3.5 w-3.5" /> {writing ? "Writing…" : "Write description with AI"}
          </button>
          <Textarea placeholder="Description (or type a few notes, then use AI)" value={f.description} onChange={ch("description")} className={`${fc} min-h-24`} data-testid="product-form-description" />
          <div className="flex items-center gap-3">
            {f.image_url && <img src={img(f.image_url)} alt="" className="h-16 w-14 object-cover rounded" data-testid="product-form-preview" />}
            <label className="flex-1 flex items-center justify-center gap-2 cursor-pointer rounded-md border border-dashed border-[#D4AF37]/30 py-3 text-xs text-[#A89F91] hover:text-[#F3E5AB]">
              <Upload className="h-4 w-4" /> {busy ? "Uploading…" : "Upload image"}
              <input type="file" accept="image/*" onChange={upload} className="hidden" data-testid="product-form-image-input" />
            </label>
          </div>
          <Input placeholder="…or paste image URL" value={f.image_url} onChange={ch("image_url")} className={fc} data-testid="product-form-image-url" />
          <label className="flex items-center gap-3 text-sm text-[#A89F91]">
            <Switch checked={f.is_new} onCheckedChange={(v) => setF({ ...f, is_new: v })} data-testid="product-form-is-new" /> Mark as fresh arrival
          </label>
          <button disabled={busy} className="btn-glow w-full rounded-full bg-[#D4AF37] py-3 font-semibold text-sm text-[#0B0907] hover:bg-[#F3E5AB] disabled:opacity-50" data-testid="product-form-submit">
            {initial ? "Save changes" : "Add to store"}
          </button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
