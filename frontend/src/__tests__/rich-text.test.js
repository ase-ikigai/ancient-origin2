import { boldParts, markBold, markLines, parse } from "@/lib/richText";

test("a mark is put on every chosen line, swapped for another, and taken off again", () => {
  const h = markLines("One\nTwo\nThree", 0, 5, "# ");
  expect(h.text).toBe("# One\n# Two\nThree");
  const sub = markLines(h.text, 0, h.text.indexOf("Three") - 1, "## ");
  expect(sub.text).toBe("## One\n## Two\nThree");
  expect(markLines(sub.text, 0, sub.text.indexOf("Three") - 1, "## ").text).toBe("One\nTwo\nThree");
});

test("bold goes round the chosen words and comes off them", () => {
  const b = markBold("a fine vase", 2, 6);
  expect(b.text).toBe("a **fine** vase");
  expect(markBold(b.text, b.start, b.end).text).toBe("a fine vase");
});

test("plain text stays plain, and unfinished marks are shown as typed", () => {
  expect(parse("").length).toBe(0);
  expect(boldParts("2 ** 3")).toHaveLength(1);
});
