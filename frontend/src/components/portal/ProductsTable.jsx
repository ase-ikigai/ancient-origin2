import { useState } from "react";
import { toast } from "sonner";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { ProductForm } from "@/components/portal/ProductForm";
import { useCategories } from "@/context/CategoriesContext";
import { api, errMsg, img, inr } from "@/lib/api";

const STATUS = {
  approved: ["In store", "text-emerald-400"],
  pending: ["Awaiting approval", "text-[#2CC4A5]"],
  rejected: ["Not approved", "text-[#1E90FF]"],
};

export function ProductsTable({ products, isAdmin, reload }) {
  const { label } = useCategories();
  const [form, setForm] = useState(null);

  const toggleStock = async (p, v) => {
    try {
      await api.patch(`/portal/products/${p.id}`, { in_stock: v });
      reload();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };
  const remove = async (p) => {
    const msg = isAdmin ? `Permanently delete "${p.name}"?` : `Mark "${p.name}" as out of stock?`;
    if (!window.confirm(msg)) return;
    try {
      await api.delete(`/portal/products/${p.id}`);
      toast.success(isAdmin ? "Deleted" : "Marked out of stock");
      reload();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  return (
    <div data-testid="products-table">
      <div className="flex items-center justify-between mb-6">
        <h2 className="font-display text-xl">{isAdmin ? "Catalogue" : "My sarees"} <span className="text-[#7486B5] text-sm">({products.length})</span></h2>
        <button onClick={() => setForm({})} className="btn-glow inline-flex items-center gap-2 rounded-full bg-[#2CC4A5] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.15em] text-[#08133A]" data-testid="add-product-button">
          <Plus className="h-4 w-4" /> Add item
        </button>
      </div>
      <div className="space-y-2">
        {products.map((p) => (
          <div key={p.id} className="flex items-center gap-4 rounded-sm border border-[#2CC4A5]/10 bg-[#10204F] p-3 hover:bg-[#142659] transition-colors" data-testid={`product-row-${p.id}`}>
            <img src={img(p.image_url)} alt="" className="h-14 w-12 object-cover rounded shrink-0 bg-[#08133A]" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{p.name}</p>
              <p className="text-xs text-[#7486B5] truncate">
                {[p.category_id && label(p.category_id).split(" › ").pop(), p.origin].filter(Boolean).join(", ") || "No category"} · {p.sale_price ? <span className="text-[#1E90FF]">{inr(p.sale_price)} sale</span> : inr(p.price)}
                {isAdmin && p.created_by_name ? ` · by ${p.created_by_name}` : ""}
              </p>
            </div>
            <span className={`hidden sm:inline text-[10px] uppercase tracking-[0.15em] ${(STATUS[p.status] || STATUS.approved)[1]}`} data-testid={`product-status-${p.id}`}>
              {(STATUS[p.status] || STATUS.approved)[0]}
            </span>
            <label className="flex items-center gap-2 text-[10px] uppercase tracking-[0.12em] text-[#A3B2D6]">
              <Switch checked={p.in_stock} onCheckedChange={(v) => toggleStock(p, v)} data-testid={`stock-toggle-${p.id}`} />
              <span className="hidden md:inline w-16">{p.in_stock ? "In stock" : "Out"}</span>
            </label>
            {isAdmin && <button onClick={() => setForm(p)} className="p-2 text-[#A3B2D6] hover:text-[#A6ECDD]" data-testid={`edit-product-${p.id}`} aria-label="Edit"><Pencil className="h-4 w-4" /></button>}
            <button onClick={() => remove(p)} className="p-2 text-[#A3B2D6] hover:text-[#1E90FF]" data-testid={`delete-product-${p.id}`} aria-label="Delete"><Trash2 className="h-4 w-4" /></button>
          </div>
        ))}
        {products.length === 0 && <p className="text-[#7486B5] text-sm">No items yet.</p>}
      </div>
      {form && <ProductForm open onOpenChange={(o) => !o && setForm(null)} initial={form.id ? form : null} isAdmin={isAdmin} onSaved={reload} />}
    </div>
  );
}
