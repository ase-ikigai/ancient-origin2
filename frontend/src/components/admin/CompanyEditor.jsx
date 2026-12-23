import { useRef, useState } from "react";
import { toast } from "sonner";
import { Medallion } from "@/components/site/Logo";
import { useAdmins } from "@/components/admin/AdminAccounts";
import { ThemePicker } from "@/components/admin/ThemePicker";
import { useBrand } from "@/context/BrandContext";
import { MODES } from "@/context/ModeContext";
import { api, errMsg } from "@/lib/api";

const field = "h-10 w-full rounded-md border border-ao-line bg-ao-sunk px-3 text-[16px] text-ao-ink placeholder:text-ao-faint outline-none focus:border-ao-accent/70";
const label = "block text-[14px] text-ao-muted mb-1.5";

// One section of the company's details, saved by itself: only what was changed in it is sent, so
// changing the theme never touches the name or logo, nor the other way round
function useSection(saved) {
  const { brand, setBrand } = useBrand();
  // Only what has been changed here, over what is saved, which may still be loading
  const [edits, setEdits] = useState({});
  const [busy, setBusy] = useState(false);
  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.patch("/admin/brand", edits);
      setBrand(data);
      setEdits({});
      toast.success(saved);
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };
  return { f: { ...brand, ...edits }, put: (k, v) => setEdits((x) => ({ ...x, [k]: v })), changed: Object.keys(edits).length > 0, busy, save };
}

function Theme() {
  const { brand } = useBrand();
  const { f, put, changed, busy, save } = useSection("Theme saved. The shop wears it now.");
  const named = (k) => MODES.find((m) => m.k === k)?.l || MODES[0].l;
  const waiting = changed && f.theme !== brand.theme;
  return (
    <form onSubmit={save} className="mt-12 border-t border-ao-line pt-8" data-testid="theme-editor">
      <h2 className="font-display text-[28px] text-ao-accent">Theme</h2>
      <p className="text-[15px] text-ao-muted mt-1 mb-4">How the shop looks for every shopper. Only you can change it. Your name, logo and collection stay as they are.</p>
      <ThemePicker value={f.theme} onChange={(k) => put("theme", k)} />
      {/* Stays in sight however long the list is, or a theme that was only picked looks as if it was saved */}
      <div className={`mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 ${waiting ? "sticky bottom-0 z-10 bg-ao-page py-3" : ""}`}>
        <button disabled={busy || !changed} className="bq-btn min-w-[160px]" data-testid="theme-save">{busy ? "Saving…" : "Save theme"}</button>
        {waiting && <p role="status" className="text-[15px] text-ao-ink" data-testid="theme-waiting">{named(f.theme)} isn't saved yet. Shoppers still see {named(brand.theme)}.</p>}
      </div>
    </form>
  );
}

// Name, logo, the lines shoppers read and how to reach the company
function Details() {
  const { f, put, changed, busy, save } = useSection("Saved. The shop shows it now.");
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);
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

  return (
    <form onSubmit={save} className="mt-8" data-testid="details-editor">
      <h2 className="font-display text-[28px] text-ao-accent">Logo and name</h2>
      <div className="mt-4 flex items-center gap-5">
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

      <p className="font-display text-[24px] text-ao-accent mt-9">Contact details</p>
      <p className="text-[15px] text-ao-muted mt-1">Anyone visiting the shop can see these. Leave out any you don't want shown.</p>
      <div className="mt-4 grid sm:grid-cols-2 gap-4">
        <div><label className={label} htmlFor="c-email">Email</label><input id="c-email" type="email" maxLength={200} value={f.email} onChange={ch("email")} className={field} data-testid="company-email" /></div>
        <div><label className={label} htmlFor="c-phone">Phone or WhatsApp</label><input id="c-phone" type="tel" maxLength={40} value={f.phone} onChange={ch("phone")} className={field} data-testid="company-phone" /></div>
        <div className="sm:col-span-2"><label className={label} htmlFor="c-address">Address</label><textarea id="c-address" rows={3} maxLength={300} value={f.address} onChange={ch("address")} className={`${field} h-auto py-2.5`} data-testid="company-address" /></div>
      </div>
      <button disabled={busy || uploading || !f.name.trim() || !changed} className="bq-btn mt-8 min-w-[160px]" data-testid="company-save">{busy ? "Saving…" : "Save details"}</button>
    </form>
  );
}

// The company's own details, shown across the shop in every theme
export function CompanyEditor() {
  const { admins, me } = useAdmins();
  if (me && !me.main) {
    return (
      <div data-testid="company-locked">
        <h1 className="font-display text-[40px] leading-none">Company</h1>
        <p className="text-[16px] text-ao-muted mt-3 max-w-[64ch]">The shop's name, logo and theme are set by the main admin, {admins.find((a) => a.main).name}.</p>
      </div>
    );
  }

  return (
    <div className="max-w-[640px]" data-testid="company-editor">
      <h1 className="font-display text-[40px] leading-none">Company</h1>
      <p className="text-[16px] text-ao-muted mt-3 max-w-[64ch]">Everyone who visits the shop sees what you choose here. Each section is saved by itself.</p>
      <Details />
      <Theme />
    </div>
  );
}
