import { Fragment } from "react";

// [words](address) becomes a link and **words** bold; everything else is as written
const LINK = /\[([^\]]+)\]\(([^)]+)\)/;
const bold = (text) => text.split("**").map((t, i) => (i % 2 ? <strong key={i} className="font-bold text-ao-ink">{t}</strong> : t));
function Line({ text }) {
  const parts = text.split(LINK);
  return parts.map((t, i) => (i % 3 === 0 ? <Fragment key={i}>{bold(t)}</Fragment> : i % 3 === 1 ? <a key={i} href={parts[i + 1]} className="link-gold break-words">{t}</a> : null));
}

const KINDS = [["### ", "h4"], ["## ", "h3"], ["# ", "h2"], ["-- ", "sub"], ["- ", "item"]];
const id = (title) => title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// A long document written one line to a paragraph (see content/privacy.js) as [{ kind, text }], with
// bullets gathered into lists and the bullets under them into lists of their own
export function outline(doc) {
  const out = [];
  for (const line of doc.split("\n")) {
    const [mark, kind] = KINDS.find(([m]) => line.startsWith(m)) || ["", "p"];
    const text = line.slice(mark.length);
    const last = out[out.length - 1];
    if (kind === "item" && last?.kind === "list") last.items.push({ text, sub: [] });
    else if (kind === "item") out.push({ kind: "list", items: [{ text, sub: [] }] });
    else if (kind === "sub") last.items[last.items.length - 1].sub.push(text);
    else out.push({ kind, text });
  }
  return out;
}

export function Policy({ doc }) {
  const blocks = outline(doc);
  return (
    <div className="text-[17px] sm:text-[18px] leading-[1.75] text-ao-ink-2 space-y-4" data-testid="policy">
      <nav aria-label="On this page" className="rounded-md border border-ao-line bg-ao-raised px-6 py-5">
        <p className="font-bold text-ao-ink">On this page</p>
        <ul className="mt-2 grid sm:grid-cols-2 gap-x-8">
          {blocks.filter((b) => b.kind === "h2").map((b) => <li key={b.text}><a href={`#${id(b.text)}`} className="block py-1 hover:text-ao-accent hover:underline underline-offset-4">{b.text}</a></li>)}
        </ul>
      </nav>
      {blocks.map((b, i) => {
        if (b.kind === "h2") return <h2 key={i} id={id(b.text)} className="scroll-mt-44 pt-10 text-[30px] sm:text-[34px] leading-tight text-ao-ink">{b.text}</h2>;
        if (b.kind === "h3") return <h3 key={i} className="pt-5 text-[21px] leading-snug font-bold text-ao-ink">{b.text}</h3>;
        if (b.kind === "h4") return <h4 key={i} className="pt-2 text-[18px] leading-snug font-bold text-ao-ink">{b.text}</h4>;
        if (b.kind === "p") return <p key={i}><Line text={b.text} /></p>;
        return (
          <ul key={i} className="list-disc pl-6 space-y-2">
            {b.items.map((it, n) => (
              <li key={n}>
                <Line text={it.text} />
                {it.sub.length > 0 && <ul className="mt-2 list-[circle] pl-6 space-y-2">{it.sub.map((s) => <li key={s}><Line text={s} /></li>)}</ul>}
              </li>
            ))}
          </ul>
        );
      })}
    </div>
  );
}
