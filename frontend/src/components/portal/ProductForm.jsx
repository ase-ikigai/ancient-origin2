import { useEffect, useState, useRef } from "react";
import { toast } from "sonner";
import { Upload } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { api, errMsg, img } from "@/lib/api";
import { CATEGORY_LABELS } from "@/lib/crafts";

const EMPTY = { name: "", origin: "", category: "saree", materials: "", size: "", care: "", price: "", sale_price: "", description: "", image_url: "", is_new: true };
const SIZE_HINT = { leather: "Sizes, e.g. UK 6-10", jacket: "Sizes, e.g. S, M, L, XL", "blue-pottery": "Dimensions, e.g. 25 cm across", apparel: "Sizes" };
const fc = "bg-[#100F0D] border-[#C4A574]/20";

export function ProductForm({ open, onOpenChange, initial, onSaved }) {
  const [f, setF] = useState(initial ? { ...EMPTY, ...initial, sale_price: initial.sale_price ?? "" } : EMPTY);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);
  const [regions, setRegions] = useState([]);
  const [newRegion, setNewRegion] = useState(false);
  const ch = (k) => (e) => setF({ ...f, [k]: e.target.value });

  useEffect(() => {
    api.get("/portal/origins").then((r) => setRegions(r.data)).catch(() => {});
  }, []);

  const pickRegion = (e) => {
    if (e.target.value === "__new") {
      setNewRegion(true);
      setF({ ...f, origin: "" });
    } else setF({ ...f, origin: e.target.value });
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append("file", file);
    setUploading(true);
    try {
      const { data } = await api.post("/upload", formData, { headers: { "Content-Type": "multipart/form-data" } });
      setF((prev) => ({ ...prev, image_url: data.url }));
      toast.success("Image uploaded");
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setUploading(false);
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
      <DialogContent className="bg-[#181614] border-[#C4A574]/25 text-[#F2EDE4] max-h-[90vh] overflow-y-auto scrollbar-thin" data-testid="product-form-dialog">
        <DialogHeader><DialogTitle className="font-display tracking-wide">{initial ? "Edit item" : "Add a new item"}</DialogTitle></DialogHeader>
        <form onSubmit={save} className="space-y-3">
          <Input required placeholder="Name" value={f.name} onChange={ch("name")} className={fc} data-testid="product-form-name" />
          <div className="grid grid-cols-2 gap-3">
            <select value={f.category} onChange={ch("category")} className={`h-9 rounded-md border px-3 text-sm ${fc}`} data-testid="product-form-category">
              {Object.entries(CATEGORY_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
            {f.category === "apparel" ? (
              <p className="h-9 flex items-center text-xs text-[#6F685E]">Shown under "Other" in the store</p>
            ) : newRegion ? (
              <div className="flex gap-2">
                <Input required autoFocus placeholder="New region, e.g. Chanderi" value={f.origin} onChange={ch("origin")} className={fc} data-testid="product-form-origin-new" />
                <button type="button" onClick={() => { setNewRegion(false); setF({ ...f, origin: "" }); }} className="text-xs text-[#A8A196] hover:text-[#F2EDE4] shrink-0">Cancel</button>
              </div>
            ) : (
              <select required value={f.origin || ""} onChange={pickRegion} className={`h-9 rounded-md border px-3 text-sm ${fc}`} data-testid="product-form-origin">
                <option value="" disabled>Choose a region…</option>
                {[...new Set([...regions, ...(f.origin ? [f.origin] : [])])].sort().map((r) => <option key={r} value={r}>{r}</option>)}
                <option value="__new">+ Add a new region…</option>
              </select>
            )}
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
          <Textarea placeholder="Description" value={f.description} onChange={ch("description")} className={`${fc} min-h-24`} data-testid="product-form-description" />
          <div className="flex items-center gap-3">
            {f.image_url && <img src={img(f.image_url)} alt="" className="h-16 w-14 object-cover rounded" data-testid="product-form-preview" />}
          </div>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFileUpload} />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
            className={`w-full flex items-center justify-center gap-2 rounded-md border border-dashed border-[#C4A574]/30 py-3 text-sm text-[#A8A196] hover:border-[#C4A574]/60 hover:text-[#E8D5AE] transition-colors ${uploading ? "opacity-50" : ""}`}
            data-testid="product-form-upload-btn"
          >
            <Upload className="h-4 w-4" />
            {uploading ? "Uploading..." : f.image_url ? "Change image" : "Upload image from computer"}
          </button>
          <div className="relative">
            <div className="absolute inset-0 flex items-center"><span className="w-full border-t border-[#C4A574]/10" /></div>
            <div className="relative flex justify-center text-xs"><span className="bg-[#181614] px-2 text-[#A8A196]/60">or paste URL</span></div>
          </div>
          <Input placeholder="Paste image URL" value={f.image_url} onChange={ch("image_url")} className={fc} data-testid="product-form-image-url" />
          <label className="flex items-center gap-3 text-sm text-[#A8A196]">
            <Switch checked={f.is_new} onCheckedChange={(v) => setF({ ...f, is_new: v })} data-testid="product-form-is-new" /> Mark as fresh arrival
          </label>
          <button disabled={busy} className="btn-glow w-full rounded-full bg-[#C4A574] py-3 font-semibold text-sm text-[#100F0D] hover:bg-[#E8D5AE] disabled:opacity-50" data-testid="product-form-submit">
            {initial ? "Save changes" : "Add to store"}
          </button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
