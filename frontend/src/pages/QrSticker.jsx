import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { Printer, ExternalLink, Download } from "lucide-react";
import { ArchMark } from "@/components/site/ArchMark";

// Stall kit: a printable sheet of QR stickers that open /special (the story page).
// Everything in .no-print disappears on paper; see the print rules in index.css.
const SIZES = [
  { id: "sm", label: "Small", mm: 38, note: "earring cards, tags" },
  { id: "md", label: "Medium", mm: 52, note: "saree bands, boxes" },
  { id: "lg", label: "Large", mm: 72, note: "bags, display cards" },
];

const INK = "#1A1613";
const EYEBROW = "text-[12px] uppercase tracking-[0.2em] text-[#D4AF37]";
const GOLD_LINK = "text-[#F3E5AB] underline underline-offset-4 decoration-1 hover:text-white transition-colors";
const PAPER = "#F7F1E6";

// A sticker printed for a stall has to work on someone else's phone, so warn about an address
// that only resolves on this machine. An address we cannot parse at all counts as not ready too.
function isLocal(value) {
  try {
    const host = new URL(value).hostname;
    return host === "localhost" || host === "127.0.0.1" || host.endsWith(".local");
  } catch {
    return true;
  }
}

function Sticker({ url, mm }) {
  const pad = mm * 0.07;
  return (
    <div
      className="print-sticker flex flex-col items-center text-center"
      style={{
        width: `${mm}mm`,
        padding: `${pad}mm`,
        background: PAPER,
        color: INK,
        border: `0.35mm solid ${INK}`,
        borderRadius: `${mm * 0.06}mm`,
      }}
      data-testid="qr-sticker"
    >
      <div style={{ width: `${mm * 0.17}mm`, color: INK }}><ArchMark className="w-full h-auto" /></div>
      <p className="font-display" style={{ fontSize: `${mm * 0.1}mm`, letterSpacing: "0.06em", marginTop: `${mm * 0.03}mm`, lineHeight: 1.1 }}>
        ANCIENT ORIGIN
      </p>
      <div style={{ marginTop: `${mm * 0.05}mm`, background: "#fff", padding: `${mm * 0.02}mm`, lineHeight: 0 }}>
        <QRCodeSVG value={url} size={512} level="Q" marginSize={4} bgColor="#ffffff" fgColor={INK} style={{ width: `${mm * 0.6}mm`, height: `${mm * 0.6}mm` }} />
      </div>
      <p className="font-serif-it" style={{ fontSize: `${mm * 0.072}mm`, marginTop: `${mm * 0.05}mm`, lineHeight: 1.25 }}>
        Scan for the story behind this piece
      </p>
    </div>
  );
}

export default function QrSticker() {
  const origin = typeof window === "undefined" ? "" : window.location.origin;
  const [url, setUrl] = useState(`${origin}/special`);
  const [size, setSize] = useState("md");
  const [copies, setCopies] = useState(12);

  const mm = SIZES.find((s) => s.id === size).mm;
  const sheet = useMemo(() => Array.from({ length: copies }, (_, i) => i), [copies]);
  const local = isLocal(url);

  return (
    <div className="min-h-screen" data-testid="qr-page">
      <div className="no-print border-b border-[#D4AF37]/15">
        <div className="mx-auto max-w-[1100px] px-5 sm:px-8 py-10">
          <p className={EYEBROW}>Stall kit</p>
          <h1 className="font-display text-4xl sm:text-5xl mt-3">Printable QR stickers</h1>
          <p className="text-[#A89F91] mt-4 max-w-2xl leading-relaxed">
            Each sticker opens the story page, then invites the reader into the store. Set the address this
            sticker should point to, pick a size, and print &mdash; only the sheet below goes on paper.
          </p>

          <div className="mt-9 grid gap-6 md:grid-cols-[1.3fr_auto_auto] md:items-end">
            <label className="block">
              <span className={EYEBROW}>Sticker points to</span>
              <input
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                spellCheck={false}
                className="mt-3 w-full rounded-lg border border-[#2A2521] bg-[#14110E] px-4 py-3 text-[15px] text-[#F5EFE6] outline-none focus:border-[#D4AF37]"
                data-testid="qr-url-input"
              />
            </label>
            <label className="block">
              <span className={EYEBROW}>Copies</span>
              <input
                type="number"
                min={1}
                max={60}
                value={copies}
                onChange={(e) => setCopies(Math.min(60, Math.max(1, Number(e.target.value) || 1)))}
                className="mt-3 w-28 rounded-lg border border-[#2A2521] bg-[#14110E] px-4 py-3 text-[15px] text-[#F5EFE6] outline-none focus:border-[#D4AF37]"
                data-testid="qr-copies-input"
              />
            </label>
            <button
              onClick={() => window.print()}
              className="btn-glow inline-flex items-center justify-center gap-2 rounded-full bg-[#D4AF37] px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.15em] text-[#0B0907] hover:bg-[#F3E5AB]"
              data-testid="qr-print-button"
            >
              <Printer className="h-4 w-4" /> Print sheet
            </button>
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            {SIZES.map((s) => (
              <button
                key={s.id}
                onClick={() => setSize(s.id)}
                className={`rounded-full border px-5 py-2.5 text-sm transition-colors ${
                  size === s.id ? "border-[#D4AF37] bg-[#D4AF37]/15 text-[#F5EFE6]" : "border-[#2A2521] text-[#A89F91] hover:text-[#F5EFE6]"
                }`}
                data-testid={`qr-size-${s.id}`}
              >
                {s.label} · {s.mm}mm <span className="text-[#6E6558]">— {s.note}</span>
              </button>
            ))}
          </div>

          {local && (
            <p className="mt-7 rounded-lg border border-[#8B1E1E]/50 bg-[#8B1E1E]/10 px-4 py-3 text-sm text-[#F3E5AB]" data-testid="qr-local-warning">
              This address only works on this computer. Before printing for a stall, replace it with your live
              domain &mdash; for example <span className="font-mono">https://ancientorigin.in/special</span>.
            </p>
          )}

          <div className="mt-7 flex flex-wrap items-center gap-6 text-sm">
            <a href={url} target="_blank" rel="noreferrer" className={`${GOLD_LINK} inline-flex items-center gap-2`} data-testid="qr-test-link">
              Test the link <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <Link to="/special" className={GOLD_LINK} data-testid="qr-preview-link">Preview the story page</Link>
            <span className="inline-flex items-center gap-2 text-[#6E6558]"><Download className="h-3.5 w-3.5" /> Print to PDF to send to a print shop</span>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[1100px] px-5 sm:px-8 py-12">
        <p className={`${EYEBROW} no-print mb-6`}>Sheet preview — {copies} × {mm}mm</p>
        <div className="print-sheet flex flex-wrap gap-5" data-testid="qr-sheet">
          {sheet.map((i) => (
            <Sticker key={i} url={url} mm={mm} />
          ))}
        </div>
      </div>
    </div>
  );
}
