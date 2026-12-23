import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";

const Ctx = createContext(null);

// The owner's category tree (Handloom/Textiles > Sarees > Kanjeevaram > …), loaded once and shared.
// `count` from the server is pieces on that node alone; `total` adds everything beneath it.
export function buildTree(list) {
  const byId = Object.fromEntries(list.map((c) => [c.id, { ...c, children: [] }]));
  const roots = [];
  list.forEach((c) => (byId[c.id].parent_id && byId[byId[c.id].parent_id] ? byId[byId[c.id].parent_id].children : roots).push(byId[c.id]));
  // The top level follows the display order (`rank`, from Admin > Categories), wherever it is shown
  const place = (n) => n.rank ?? n.position;
  const order = (nodes) => nodes.sort((a, b) => place(a) - place(b)).forEach((n) => order(n.children));
  order(roots);
  const sum = (n) => (n.total = n.count + n.children.reduce((s, k) => s + sum(k), 0));
  roots.forEach(sum);
  const path = (id) => {
    const out = [];
    for (let n = byId[id]; n; n = byId[n.parent_id]) out.unshift(n);
    return out;
  };
  // Every node in reading order with its depth, for indented pickers
  const flat = [];
  const walk = (nodes, depth) => nodes.forEach((n) => { flat.push({ ...n, depth }); walk(n.children, depth + 1); });
  walk(roots, 0);
  const label = (id) => path(id).map((n) => n.name).join(" › ");
  const subtree = (id) => (byId[id] ? [id, ...byId[id].children.flatMap((k) => subtree(k.id))] : []);
  return { roots, byId, path, flat, label, subtree };
}

// A heading's shelves as the owner's list sets them out: sub headings, each with its sub-sub headings.
// Where there is a level more (Handloom/Textiles > Sarees > Kanjeevaram > Pure Zari) that middle one
// names a part of its own, whose types are the sub headings; the rest make up the last part.
export function arrange(node) {
  const deep = (k) => k.children.some((g) => g.children.length);
  const part = (name, subs) => ({ name, groups: subs.filter((k) => k.children.length), single: subs.filter((k) => !k.children.length) });
  const rest = node.children.filter((k) => !deep(k));
  return [...node.children.filter(deep).map((k) => part(k, k.children)), ...(rest.length ? [part(null, rest)] : [])];
}

export function CategoriesProvider({ children }) {
  const [list, setList] = useState(null);
  const reload = useCallback(() => api.get("/categories").then((r) => setList(r.data)).catch(() => setList((l) => l || [])), []);
  useEffect(() => {
    reload();
  }, [reload]);
  const tree = useMemo(() => buildTree(list || []), [list]);
  return <Ctx.Provider value={{ ...tree, loaded: list !== null, reload }}>{children}</Ctx.Provider>;
}

export const useCategories = () => useContext(Ctx);
