import { useState } from "react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { api, errMsg } from "@/lib/api";

// Must match ORDER_STATUSES in backend/server.py.
const STATUSES = ["Confirmed", "Making", "Dispatched", "Delivered", "Cancelled"];
const sel = "h-10 rounded-md border border-[#D4AF37]/20 bg-[#0B0907] px-3 text-sm";

export function OrderActions({ order, onChange }) {
  const [status, setStatus] = useState(STATUSES.includes(order.status) ? order.status : "Confirmed");
  const [note, setNote] = useState("");

  const post = async () => {
    try {
      const { data } = await api.post(`/orders/${order.id}/updates`, { status, note });
      toast.success(`Order marked ${status}`);
      setNote("");
      onChange(data);
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  return (
    <div className="flex flex-col sm:flex-row gap-2" data-testid="post-update-section">
      <select value={status} onChange={(e) => setStatus(e.target.value)} className={sel} data-testid="update-status-select">
        {STATUSES.map((s) => <option key={s}>{s}</option>)}
      </select>
      <Input placeholder="Note for the customer (optional)" value={note} onChange={(e) => setNote(e.target.value)} className="bg-[#0B0907] border-[#D4AF37]/20 flex-1" data-testid="update-note-input" />
      <button onClick={post} className="btn-glow rounded-full border border-[#D4AF37]/50 px-5 py-2 text-sm text-[#F3E5AB] hover:bg-[#D4AF37] hover:text-[#0B0907]" data-testid="post-update-button">Update status</button>
    </div>
  );
}
