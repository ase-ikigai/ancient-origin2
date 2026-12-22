import { useRef, useState } from "react";
import { toast } from "sonner";
import { Medallion } from "@/components/site/Logo";
import { useAdmins } from "@/components/admin/AdminAccounts";
import { ThemePicker } from "@/components/admin/ThemePicker";
import { useBrand } from "@/context/BrandContext";
import { api, errMsg } from "@/lib/api";

const field = "h-10 w-full rounded-md border border-ao-line bg-ao-sunk px-3 text-[16px] text-ao-ink placeholder:text-ao-faint outline-none focus:border-ao-accent/70";
const label = "block text-[14px] text-ao-muted mb-1.5";

// The company's own details, shown across the shop in every theme
export function CompanyEditor() {
  const { brand, setBrand } = useBrand();
  const { admins, me } = useAdmins();
  // Only what has been changed here, over what is saved, which may still be loading
  const [edits, setEdits] = useState({});
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);
  const f = { ...brand, ...edits };
  const put = (k, v) => setEdits((x) => ({ ...x, [k]: v }));
  const ch = (k) => (e) => put(k, e.target.value);

  const upload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    setUploading(true);
    try {
      const { data } = await api.post("/upload", fd, { headers: { "Content-Type": "multipart/form-data" } });
      put("logo_url", data.url);
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setUploading(false);
    }
  };

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.patch("/admin/brand", edits);
      setBrand(data);
      setEdits({});
      toast.success("Saved. The shop shows it now.");
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  if (me && !me.main) {
    return (
      <div data-testid="company-locked">
        <h1 className="font-display text-[40px] leading-none">Company</h1>
        <p className="text-[16px] text-ao-muted mt-3 max-w-[64ch]">The shop's name, logo and theme are set by the main admin, {admins.find((a) => a.main).name}.</p>
      </div>
    );
  }

  return (
    <form onSubmit={save} className="max-w-[640px]" data-testid="company-editor">
      <h1 className="font-display text-[40px] leading-none">Company</h1>
      <p className="text-[16px] text-ao-muted mt-3 max-w-[64ch]">Your name, logo, theme and contact details. Everyone who visits the shop sees what you choose here.</p>

      <div className="mt-8 flex items-center gap-5">
        <Medallion src={f.logo_url} className="h-20 w-20" />
        <div>
          <span className={label}>Logo</span>
          <input ref={fileRef} type="file" accept=".jpg,.jpeg,.png,.webp,.gif" className="hidden" onChange={upload} aria-label="Logo file" data-testid="company-logo-file" />
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={uploading} onClick={() => fileRef.current.click()} className="bq-ghost !h-9 !px-3.5 !text-[15px]" data-testid="company-logo-upload">{uploading ? "Uploading…" : "Upload a logo"}</button>
            {f.logo_url && <button type="button" onClick={() => put("logo_url", "")} className="bq-ghost !h-9 !px-3.5 !text-[15px]" data-testid="company-logo-reset">Use the original logo</button>}
          </div>
          <p className="text-[14px] text-ao-faint mt-1.5">JPG, PNG, WebP or GIF, up to 5 MB. A square picture works best.</p>
        </div>
      </div>

      <div className="mt-7 space-y-4">
        <div><label className={label} htmlFor="c-name">Company name</label><input id="c-name" required maxLength={40} value={f.name} onChange={ch("name")} className={field} data-testid="company-name" /></div>
        <div><label className={label} htmlFor="c-line">Line under the name, optional</label><input id="c-line" maxLength={80} value={f.tagline} onChange={ch("tagline")} className={field} data-testid="company-tagline" /></div>
        <div>
          <label className={label} htmlFor="c-ship">Delivery line on every item, optional</label>
          <input id="c-ship" maxLength={60} value={f.shipping_note} onChange={ch("shipping_note")} placeholder="e.g. Free shipping on orders over ₹899" className={field} data-testid="company-shipping" />
          <p className="text-[14px] text-ao-faint mt-1.5">It only tells shoppers; the checkout doesn't add a delivery charge.</p>
        </div>
      </div>

      <p className="font-display text-[24px] text-ao-accent mt-9">Theme</p>
      <p className="text-[15px] text-ao-muted mt-1 mb-4">How the shop looks for every shopper. Only you can change it, and the collection stays the same.</p>
      <ThemePicker value={f.theme} onChange={(k) => put("theme", k)} />

      <p className="font-display text-[24px] text-ao-accent mt-9">Contact details</p>
      <p className="text-[15px] text-ao-muted mt-1">Anyone visiting the shop can see these. Leave out any you don't want shown.</p>
      <div className="mt-4 grid sm:grid-cols-2 gap-4">
        <div><label className={label} htmlFor="c-email">Email</label><input id="c-email" type="email" maxLength={200} value={f.email} onChange={ch("email")} className={field} data-testid="company-email" /></div>
        <div><label className={label} htmlFor="c-phone">Phone or WhatsApp</label><input id="c-phone" type="tel" maxLength={40} value={f.phone} onChange={ch("phone")} className={field} data-testid="company-phone" /></div>
        <div className="sm:col-span-2"><label className={label} htmlFor="c-address">Address</label><textarea id="c-address" rows={3} maxLength={300} value={f.address} onChange={ch("address")} className={`${field} h-auto py-2.5`} data-testid="company-address" /></div>
      </div>
      <button disabled={busy || uploading || !f.name.trim() || !Object.keys(edits).length} className="bq-btn mt-8 min-w-[160px]" data-testid="company-save">{busy ? "Saving…" : "Save changes"}</button>
    </form>
  );
}
