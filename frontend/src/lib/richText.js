// The small set of marks a description can carry: "# " starts a heading, "## " a subheading, "- " a
// bullet, and **words** are bold. Plain text without any of them reads exactly as it was typed.
const MARKS = [["## ", "sub"], ["# ", "head"], ["- ", "item"]];

export function parse(text) {
  const blocks = [];
  let open = false; // whether the last paragraph is still going
  for (const line of String(text || "").split("\n")) {
    const mark = MARKS.find(([m]) => line.startsWith(m));
    const last = blocks[blocks.length - 1];
    if (mark) {
      const words = line.slice(mark[0].length).trim();
      if (mark[1] === "item" && last?.kind === "list") last.items.push(words);
      else if (words) blocks.push(mark[1] === "item" ? { kind: "list", items: [words] } : { kind: mark[1], text: words });
      open = false;
    } else if (!line.trim()) {
      open = false;
    } else if (open) {
      last.text += `\n${line}`;
    } else {
      blocks.push({ kind: "text", text: line });
      open = true;
    }
  }
  return blocks;
}

// Text in pieces, the odd ones bold
export const boldParts = (text) => text.split(/\*\*(.+?)\*\*/);

// Marks every line the selection touches, or unmarks them if they all carry that mark already.
// Returns the new text and what should be selected in it.
export function markLines(text, start, end, mark) {
  const from = text.lastIndexOf("\n", start - 1) + 1;
  const stop = text.indexOf("\n", end);
  const to = stop === -1 ? text.length : stop;
  const lines = text.slice(from, to).split("\n");
  const has = (l) => MARKS.find(([m]) => l.startsWith(m))?.[0] || "";
  const off = lines.every((l) => has(l) === mark);
  const made = lines.map((l) => (off ? "" : mark) + l.slice(has(l).length)).join("\n");
  return { text: text.slice(0, from) + made + text.slice(to), start: off ? from : from + mark.length, end: from + made.length };
}

export function markBold(text, start, end) {
  const picked = text.slice(start, end);
  if (text.slice(start - 2, start) === "**" && text.slice(end, end + 2) === "**")
    return { text: text.slice(0, start - 2) + picked + text.slice(end + 2), start: start - 2, end: end - 2 };
  const words = picked || "bold words";
  return { text: `${text.slice(0, start)}**${words}**${text.slice(end)}`, start: start + 2, end: start + 2 + words.length };
}
