import { boldParts, parse } from "@/lib/richText";

const Words = ({ text }) => boldParts(text).map((t, i) => (i % 2 ? <strong key={i} className="font-extrabold text-ao-ink">{t}</strong> : t));

// A description as shoppers read it, with the headings, subheadings, bold and bullets the owner chose
export function RichText({ text, className = "", testid }) {
  return (
    <div className={`space-y-3 ${className}`} data-testid={testid}>
      {parse(text).map((b, i) =>
        b.kind === "head" ? <h2 key={i} className="text-[26px] leading-tight font-extrabold text-ao-ink pt-3 first:pt-0"><Words text={b.text} /></h2>
        : b.kind === "sub" ? <h3 key={i} className="text-[20px] leading-snug font-bold text-ao-ink pt-1"><Words text={b.text} /></h3>
        : b.kind === "list" ? <ul key={i} className="list-disc pl-6 space-y-1">{b.items.map((t, n) => <li key={n}><Words text={t} /></li>)}</ul>
        : <p key={i} className="whitespace-pre-line"><Words text={b.text} /></p>)}
    </div>
  );
}
