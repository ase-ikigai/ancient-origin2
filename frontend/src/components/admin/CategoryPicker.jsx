import { useMemo } from "react";
import { useCategories } from "@/context/CategoriesContext";
import { api } from "@/lib/api";

const NEW = "new:";
const SEP = " › ";

// The store's own tree together with every ready-made category (`usual`, each a path from the top).
// One that isn't in the store yet has the value "new:Jewellery › Bangles" and is only added to the
// store when it's really used (see realCategory), so looking through the list leaves nothing behind.
export function everyCategory(roots, usual) {
  const copy = (nodes) => nodes.map((n) => ({ id: n.id, name: n.name, children: copy(n.children) }));
  const tree = copy(roots);
  usual.forEach((path) => {
    let level = tree;
    path.forEach((name, i) => {
      let node = level.find((n) => n.name.toLowerCase() === name.toLowerCase());
      if (!node) level.push((node = { id: NEW + path.slice(0, i + 1).join(SEP), name, children: [] }));
      level = node.children;
    });
  });
  const flat = [];
  const walk = (nodes, depth) => nodes.forEach((n) => { flat.push({ id: n.id, name: n.name, depth }); walk(n.children, depth + 1); });
  walk(tree, 0);
  return flat;
}

// The id to file something under, adding a ready-made category to the store first if need be
export async function realCategory(value) {
  if (!value?.startsWith(NEW)) return value || null;
  return (await api.post("/admin/categories/suggested", { path: value.slice(NEW.length).split(SEP) })).data.id;
}

// A plain select over the whole tree, indented by depth so "Pure Zari" reads as part of Kanjeevaram.
// `exclude` hides a branch (a category can't be moved inside itself); `usual` also offers every
// ready-made category.
export function CategoryPicker({ value, onChange, empty = "No category", exclude = [], usual, className, ...rest }) {
  const { flat, roots } = useCategories();
  const all = useMemo(() => (usual ? everyCategory(roots, usual) : flat), [usual, roots, flat]);
  return (
    <select value={value || ""} onChange={(e) => onChange(e.target.value)} className={className} {...rest}>
      <option value="">{empty}</option>
      {all.filter((n) => !exclude.includes(n.id)).map((n) => (
        <option key={n.id} value={n.id}>{"\u00A0\u00A0\u00A0".repeat(n.depth) + n.name}</option>
      ))}
    </select>
  );
}
