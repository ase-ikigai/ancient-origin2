import { toast } from "sonner";
import { api, errMsg, img, inr } from "@/lib/api";

export function Approvals({ products, reload }) {
  const pending = products.filter((p) => p.status === "pending");
  const rejected = products.filter((p) => p.status === "rejected");
  const act = async (p, approve) => {
    try {
      await api.post(`/admin/products/${p.id}/approve`, { approve });
      toast.success(approve ? "Approved - now live in store" : "Rejected");
      reload();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };
  return (
    <div data-testid="approvals-panel">
      <h2 className="font-display text-xl mb-6">Waiting for approval <span className="text-[#6F685E] text-sm">({pending.length})</span></h2>
      {pending.length === 0 && <p className="text-[#6F685E] text-sm" data-testid="approvals-empty">Nothing waiting. All looms are in harmony.</p>}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {pending.map((p) => (
          <div key={p.id} className="rounded-sm border border-[#C4A574]/15 bg-[#181614] overflow-hidden" data-testid={`approval-card-${p.id}`}>
            <img src={img(p.image_url)} alt="" className="aspect-[4/3] w-full object-cover bg-[#100F0D]" />
            <div className="p-4">
              <p className="font-display text-sm">{p.name}</p>
              <p className="text-xs text-[#6F685E] mt-1">{p.origin} · {inr(p.price)} · by {p.created_by_name}</p>
              <p className="text-xs text-[#A8A196] mt-2 line-clamp-3">{p.description}</p>
              <div className="flex gap-2 mt-4">
                <button onClick={() => act(p, true)} className="flex-1 rounded-full bg-[#C4A574] py-2 text-xs font-semibold text-[#100F0D]" data-testid={`approve-${p.id}`}>Approve</button>
                <button onClick={() => act(p, false)} className="flex-1 rounded-full border border-[#C9915F]/50 py-2 text-xs text-[#C9915F]" data-testid={`reject-${p.id}`}>Reject</button>
              </div>
            </div>
          </div>
        ))}
      </div>
      {rejected.length > 0 && (
        <div className="mt-12" data-testid="rejected-list">
          <h2 className="font-display text-xl mb-2">Rejected <span className="text-[#6F685E] text-sm">({rejected.length})</span></h2>
          <p className="text-sm text-[#A8A196] mb-5">These are hidden from the store. Publish one to put it in the catalogue and the store.</p>
          <div className="space-y-2">
            {rejected.map((p) => (
              <div key={p.id} className="flex items-center gap-4 rounded-lg border border-[#35312B] bg-[#181614] p-3" data-testid={`rejected-${p.id}`}>
                <img src={img(p.image_url)} alt="" className="h-14 w-12 object-cover rounded shrink-0 bg-[#100F0D]" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{p.name}</p>
                  <p className="text-xs text-[#6F685E] truncate">{p.origin} · {inr(p.price)} · by {p.created_by_name}</p>
                </div>
                <button onClick={() => act(p, true)} className="rounded-lg border border-[#35312B] px-3 py-1.5 text-xs text-[#E8D5AE] hover:border-[#C4A574]/60" data-testid={`publish-${p.id}`}>Publish</button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
