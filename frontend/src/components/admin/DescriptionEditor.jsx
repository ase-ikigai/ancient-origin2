import { useRef } from "react";
import { Bold, Heading1, Heading2, List } from "lucide-react";
import { RichText } from "@/components/site/RichText";
import { markBold, markLines } from "@/lib/richText";

const TOOLS = [
  { k: "heading", l: "Heading", icon: Heading1, run: (t, a, b) => markLines(t, a, b, "# ") },
  { k: "subheading", l: "Subheading", icon: Heading2, run: (t, a, b) => markLines(t, a, b, "## ") },
  { k: "bold", l: "Bold", icon: Bold, run: markBold },
  { k: "bullets", l: "Bullets", icon: List, run: (t, a, b) => markLines(t, a, b, "- ") },
];

// The description, with buttons that make the chosen line a heading or subheading, or the chosen
// words bold, and underneath it exactly what a shopper will see.
export function DescriptionEditor({ id, value, onChange, className }) {
  const box = useRef(null);
  const use = (tool) => {
    const el = box.current;
    const made = tool.run(value, el.selectionStart, el.selectionEnd);
    onChange(made.text);
    // Once the new text is in the box, choose the same words again so another button can follow
    setTimeout(() => {
      el.focus();
      el.setSelectionRange(made.start, made.end);
    }, 0);
  };
  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-2" role="toolbar" aria-label="Description style">
        {TOOLS.map((t) => (
          <button key={t.k} type="button" onClick={() => use(t)} className="inline-flex h-10 items-center gap-1.5 rounded-md border border-ao-line px-3 text-[16px] font-semibold text-ao-ink hover:border-ao-accent" data-testid={`desc-${t.k}`}>
            <t.icon className="h-4 w-4" aria-hidden /> {t.l}
          </button>
        ))}
      </div>
      <textarea ref={box} id={id} rows={8} value={value} onChange={(e) => onChange(e.target.value)} placeholder="What it's made of, how it's made, its size" className={className} data-testid="product-form-description" />
      <p className="mt-1.5 text-[15px] text-ao-muted">Click on a line and press Heading or Subheading, or choose some words and press Bold. Press again to undo it.</p>
      {value.trim() && (
        <div className="mt-4 border border-ao-line p-4" data-testid="desc-preview">
          <p className="mb-3 text-[15px] font-semibold text-ao-muted">What shoppers see</p>
          <RichText text={value} className="text-[17px] leading-[1.7] text-ao-ink-2" />
        </div>
      )}
    </div>
  );
}
