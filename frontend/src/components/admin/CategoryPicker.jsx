import { useCategories } from "@/context/CategoriesContext";

// A plain select over the whole tree, indented by depth so "Pure Zari" reads as part of Kanjeevaram.
// `exclude` hides a branch (a category can't be moved inside itself).
export function CategoryPicker({ value, onChange, empty = "No category", exclude = [], className, ...rest }) {
  const { flat } = useCategories();
  return (
    <select value={value || ""} onChange={(e) => onChange(e.target.value)} className={className} {...rest}>
      <option value="">{empty}</option>
      {flat.filter((n) => !exclude.includes(n.id)).map((n) => (
        <option key={n.id} value={n.id}>{"\u00A0\u00A0\u00A0".repeat(n.depth) + n.name}</option>
      ))}
    </select>
  );
}
