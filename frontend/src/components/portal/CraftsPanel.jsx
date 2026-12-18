import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { api, errMsg } from "@/lib/api";
import { CRAFT_COLORS, clearCraftsCache } from "@/lib/crafts";

const fc = "bg-[#0B0907] border-[#D4AF37]/20";

// Lets the admin edit the story shown at the top of each craft page.
export function CraftsPanel() {
  const [crafts, setCrafts] = useState([]);
  const [slug, setSlug] = useState("saree");
  const [f, setF] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get("/categories").then((r) => setCrafts(r.data));
  }, []);
  useEffect(() => {
    const c = crafts.find((x) => x.slug === slug);
    if (c) setF({ ...c, steps: c.steps.join("\n") });
  }, [slug, crafts]);

  const ch = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { slug: _s, ...rest } = f;
      const { data } = await api.patch(`/admin/categories/${slug}`, { ...rest, steps: f.steps.split("\n").map((s) => s.trim()).filter(Boolean) });
      setCrafts((list) => list.map((c) => (c.slug === slug ? data : c)));
      clearCraftsCache();
      toast.success(`${data.name} story saved`);
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid lg:grid-cols-[14rem_1fr] gap-8" data-testid="crafts-panel">
      <div className="flex lg:flex-col gap-2 overflow-x-auto">
        {crafts.map((c) => (
          <button key={c.slug} onClick={() => setSlug(c.slug)} className={`shrink-0 text-left rounded-sm px-4 py-3 text-sm border-l-4 ${slug === c.slug ? "bg-[#1D1915] text-[#F3E5AB]" : "text-[#A89F91] hover:bg-[#14110E]"}`} style={{ borderColor: CRAFT_COLORS[c.slug] }} data-testid={`craft-tab-${c.slug}`}>
            {c.name}
          </button>
        ))}
      </div>
      {f && (
        <form onSubmit={save} className="space-y-4 max-w-2xl">
          <label className="block text-sm text-[#A89F91]">Name<Input value={f.name} onChange={ch("name")} className={`${fc} mt-1`} /></label>
          <label className="block text-sm text-[#A89F91]">Tagline<Input value={f.tagline} onChange={ch("tagline")} className={`${fc} mt-1`} /></label>
          <label className="block text-sm text-[#A89F91]">Where it comes from<Input value={f.region} onChange={ch("region")} className={`${fc} mt-1`} /></label>
          <label className="block text-sm text-[#A89F91]">Introduction<Textarea value={f.intro} onChange={ch("intro")} className={`${fc} mt-1 min-h-20`} /></label>
          <label className="block text-sm text-[#A89F91]">How it's made (one step per line)<Textarea value={f.steps} onChange={ch("steps")} className={`${fc} mt-1 min-h-28`} /></label>
          <label className="block text-sm text-[#A89F91]">Motifs and meaning<Textarea value={f.motifs} onChange={ch("motifs")} className={`${fc} mt-1 min-h-20`} /></label>
          <label className="block text-sm text-[#A89F91]">Care<Textarea value={f.care} onChange={ch("care")} className={`${fc} mt-1 min-h-20`} /></label>
          <label className="block text-sm text-[#A89F91]">Header image URL (optional)<Input value={f.hero_image || ""} onChange={ch("hero_image")} className={`${fc} mt-1`} /></label>
          <button disabled={busy} className="btn-glow rounded-full bg-[#D4AF37] px-8 py-3 text-sm font-semibold text-[#0B0907] hover:bg-[#F3E5AB] disabled:opacity-50" data-testid="craft-save">
            {busy ? "Saving…" : "Save story"}
          </button>
        </form>
      )}
    </div>
  );
}
